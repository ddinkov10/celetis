import { lstat, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { HostError } from './lib/command/errors.ts';
import { commandInput, createOperation, locateCheckouts } from './lib/command/operation.ts';
import { engineReader, readConfig } from './lib/config/config.ts';
import { ConfigError, describeConfigError } from './lib/config/core.ts';
import { type ExitCode, exits, usage } from './lib/contract/contract.ts';
import { hostChoices } from './lib/host/names.ts';
import { lessonPages, lessonRules, type RuleReport } from './lib/lesson/lookup.ts';
import {
  isLessonName,
  LessonError,
  type LessonSnapshot,
  type ReviewSnapshot,
  type StoreResult,
  validateCapture,
  validateReviewRequest,
  validateReviewSnapshot,
} from './lib/lesson/record.ts';
import { resolveCommit } from './lib/lesson/revision.ts';
import {
  applyLessonReview,
  captureLesson,
  previewLessonReview,
  readLessonIndex,
  readLessons,
  recoverLessons,
} from './lib/lesson/store.ts';
import { installRecorder, markDefect } from './lib/state/events.ts';

function indexArguments(words: readonly string[]): { page: string; since?: string } | null {
  let page: string | undefined;
  let since: string | undefined;
  for (let i = 0; i < words.length; i++) {
    const word = words[i] as string;
    if (word === '--since') {
      if (since !== undefined || i + 1 === words.length) return null;
      since = words[++i];
    } else if (page === undefined) page = word;
    else return null;
  }
  return page === undefined ? null : { page, since };
}

export async function main(argv: string[]): Promise<ExitCode> {
  try {
    const selected = commandInput(argv);
    if (!selected.explicit)
      throw new LessonError(exits.usage, 'lesson-store', `select --agent ${hostChoices} explicitly`);
    const [act, argument, digest] = selected.args;
    const flags = act === 'rule' ? selected.args.slice(1) : [];
    const names = flags.filter((_, i) => i % 2);
    const index = act === 'index' ? indexArguments(selected.args.slice(1)) : null;
    if (
      !(
        (act === 'read' && (argument === 'main' || argument === 'active') && selected.args.length === 2) ||
        (act === 'index' && index !== null) ||
        (act === 'rule' &&
          flags.length > 0 &&
          flags.length % 2 === 0 &&
          flags.every((word, i) => i % 2 || word === '--name')) ||
        ((act === 'capture' || act === 'preview') && argument && selected.args.length === 2) ||
        (act === 'apply' && argument && digest && selected.args.length === 3) ||
        (act === 'recover' && selected.args.length === 1)
      )
    )
      throw new LessonError(exits.usage, 'lesson-store', usage('lesson-store'));
    if (index && !/^[1-9][0-9]*$/.test(index.page))
      throw new LessonError(exits.usage, 'index', `need a page number from 1, not ${JSON.stringify(index.page)}`);
    for (const name of names)
      if (!isLessonName(name))
        throw new LessonError(exits.usage, '--name', `need a lesson name, not ${JSON.stringify(name)}`);
    const cwd = process.cwd();
    const since = index?.since === undefined ? undefined : await resolveCommit(cwd, index.since);
    if (since === null)
      throw new LessonError(exits.usage, 'index', `revision ${index?.since} is not a commit of this checkout`);
    const checkout = await locateCheckouts(cwd).catch((error: unknown) => {
      throw new LessonError(
        error instanceof HostError ? error.code : exits.blocked,
        cwd,
        error instanceof Error ? error.message : String(error),
      );
    });
    await createOperation(checkout, { explicit: selected.explicit }, 'host');
    for (const root of new Set([checkout.main, checkout.active]))
      if (root) {
        const config = join(root, '.celetis.yaml');
        const exists = await lstat(config).catch((error: unknown) => {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
          throw new LessonError(exits.blocked, config, error instanceof Error ? error.message : String(error));
        });
        if (exists) {
          try {
            readConfig(root);
          } catch (error) {
            throw new LessonError(
              exits.usage,
              config,
              error instanceof ConfigError
                ? describeConfigError(error, await engineReader(root))
                : error instanceof Error
                  ? error.message
                  : String(error),
            );
          }
        }
      }
    if (index) {
      const read = await readLessonIndex(cwd, since);
      const changed = read.changed;
      const pages = lessonPages(
        changed ? read.snapshot.active.filter((lesson) => changed.has(lesson.path)) : read.snapshot.active,
        since ? `lesson-store index --since ${since}` : 'lesson-store index',
        read.revision,
      );
      const page = pages[Number(index.page) - 1];
      if (page === undefined)
        throw new LessonError(exits.usage, 'index', `page ${index.page} is past the last page ${pages.length}`);
      process.stdout.write(page);
      return exits.done;
    }
    let result: LessonSnapshot | ReviewSnapshot | StoreResult | RuleReport;
    if (act === 'rule') result = lessonRules(await readLessons(cwd, 'active'), names);
    else if (act === 'read') result = await readLessons(cwd, argument as 'main' | 'active');
    else if (act === 'recover') result = await recoverLessons(cwd);
    else {
      const file = resolve(cwd, argument as string);
      let input: unknown;
      let bytes: Buffer;
      try {
        bytes = await readFile(file);
      } catch (error) {
        throw new LessonError(exits.blocked, file, error instanceof Error ? error.message : String(error));
      }
      try {
        input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      } catch {
        throw new LessonError(exits.usage, file, 'need valid UTF-8 JSON');
      }
      if (act === 'capture') result = await captureLesson(cwd, validateCapture(input, file));
      else if (act === 'preview') result = await previewLessonReview(cwd, validateReviewRequest(input, file));
      else result = await applyLessonReview(cwd, validateReviewSnapshot(input, file), digest as string);
    }
    console.log(JSON.stringify(result));
    return exits.done;
  } catch (error) {
    if (!(error instanceof LessonError)) markDefect(error);
    console.error(`lesson-store: ${error instanceof Error ? error.message : String(error)}`);
    return error instanceof LessonError || error instanceof HostError ? error.code : exits.internal;
  }
}
if (import.meta.main) {
  installRecorder('lesson-store');
  process.exitCode = await main(process.argv.slice(2));
}
