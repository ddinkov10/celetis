import { lstat, mkdir, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { HostError } from '../../command/errors.ts';
import { ConfigError } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { decodeWiring, encodeWiring } from '../bytes.ts';
import { editJSON, jsonStyle, layoutJSON } from '../json-layout.ts';
import { configFile, destinationProblem, oldRecord } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { ProjectConfig } from './config.ts';
import { fail } from './refusal.ts';

type WiringChange = { kind: 'write'; contents: Buffer } | { kind: 'delete' };

export class WiringFiles {
  constructor(
    private readonly checkout: Checkout,
    private readonly project: ProjectConfig,
  ) {}

  files = new Map<string, WiringChange>();

  async get(path: string): Promise<string> {
    await this.checkDestination(path);
    const planned = this.files.get(path);
    if (planned) return planned.kind === 'delete' ? '' : decodeWiring(path, this.checkout.folder, planned.contents);
    try {
      return decodeWiring(path, this.checkout.folder, await readFile(join(this.checkout.cwd, path)));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked);
    }
  }
  async text(path: string): Promise<string | undefined> {
    await this.checkDestination(path);
    let source: Buffer;
    try {
      source = await readFile(join(this.checkout.cwd, path));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked);
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(source);
    } catch {
      fail(`${path}: need valid UTF-8`, exits.usage);
    }
  }
  async checkDestination(path: string): Promise<void> {
    const problem = await destinationProblem(this.checkout.cwd, path);
    if (problem) fail(problem.message, problem.kind === 'blocked' ? exits.blocked : exits.prerequisite);
  }
  async there(path: string): Promise<boolean> {
    return (
      (await lstat(join(this.checkout.cwd, path)).catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return null;
        fail(`cannot inspect ${path}: ${error.message}`, exits.blocked);
      })) !== null
    );
  }
  put(path: string, contents: string | Buffer): void {
    this.files.set(path, {
      kind: 'write',
      contents: typeof contents === 'string' ? encodeWiring(path, this.checkout.folder, contents) : contents,
    });
  }
  async putJSON(path: string, doc: unknown, replaced: readonly (readonly string[])[]): Promise<void> {
    if (!(await this.there(path))) {
      this.put(path, `${layoutJSON(doc, jsonStyle(''))}\n`);
      return;
    }
    const bytes = await readFile(join(this.checkout.cwd, path)).catch((error: unknown) =>
      fail(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`, exits.blocked),
    );
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      fail(`${path}: need valid UTF-8; repair the file by hand first`);
    }
    const edited = editJSON(text, doc, jsonStyle(text), replaced);
    let value: unknown;
    try {
      value = JSON.parse(edited);
    } catch {}
    if (!isDeepStrictEqual(value, doc))
      fail(`cannot preserve unrelated values of ${path}; repair the file by hand first`);
    this.put(path, edited);
  }
  async writeTree(): Promise<void> {
    for (const path of this.files.keys()) await this.checkDestination(path);
    for (const [path, file] of this.files) {
      try {
        const absolute = join(this.checkout.cwd, path);
        await this.checkDestination(path);
        if (file.kind === 'delete') {
          if (await this.there(path)) await unlink(absolute);
          if (path === oldRecord)
            await rmdir(dirname(absolute)).catch((error: NodeJS.ErrnoException) => {
              if (!['ENOTEMPTY', 'EEXIST', 'ENOENT'].includes(error.code ?? '')) throw error;
            });
          continue;
        }
        if (!(await this.there(path)) || !(await this.getUnplanned(path)).equals(file.contents)) {
          await this.checkDestination(path);
          await mkdir(dirname(absolute), { recursive: true });
          await this.checkDestination(path);
          await writeFile(absolute, file.contents);
          if (path === configFile) this.project.config = await this.project.read(this.checkout.cwd);
        }
      } catch (error) {
        fail(
          `cannot write ${path}: ${error instanceof Error ? error.message : String(error)}; review the partial product diff before retrying`,
          error instanceof HostError ? error.code : error instanceof ConfigError ? exits.usage : exits.blocked,
        );
      }
    }
  }
  private async getUnplanned(path: string): Promise<Buffer> {
    await this.checkDestination(path);
    return readFile(join(this.checkout.cwd, path));
  }
}
