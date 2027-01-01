import { mkdtemp, rm, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { localOrderFile, readLocalOrder, removeLocalOrder } from '../../agent/order.ts';
import type { Operation } from '../../command/operation.ts';
import { type Config, printable } from '../../config/core.ts';
import { type ExitCode, exits } from '../../contract/contract.ts';
import { missingKey } from '../../services/services.ts';
import { passOn } from '../../state/events.ts';
import { repositoryLayout, withLock } from '../../state/state.ts';
import { runSetup } from '../../workflow/worktree.ts';
import { configFile, lockFile, oldRecord } from '../wiring.ts';
import { ProjectCheck } from './check.ts';
import { Checkout } from './checkout.ts';
import { Commit } from './commit.ts';
import { ProjectConfig } from './config.ts';
import { ConfigFields } from './fields.ts';
import { WiringFiles } from './files.ts';
import { Lanes } from './lane.ts';
import { OwnedLines } from './lines.ts';
import { OpenCodeConfig } from './opencode.ts';
import type { Command } from './options.ts';
import { Ownership } from './ownership.ts';
import { WiringPlan } from './plan.ts';
import { fail } from './refusal.ts';
import { Report } from './report.ts';
import { ClaudeSettings } from './settings.ts';
import { TrackerSetup } from './tracker.ts';
import { TrunkCheck } from './trunk.ts';

export class Setup {
  private readonly report: Report;
  private readonly checkout: Checkout;
  private readonly project: ProjectConfig;
  private readonly trunkCheck: TrunkCheck;
  private readonly wiring: WiringFiles;
  private readonly ownership: Ownership;
  private readonly projectCheck: ProjectCheck;
  private readonly commit: Commit;
  private readonly lanes: Lanes;
  private readonly tracker: TrackerSetup;
  private readonly wiringPlan: WiringPlan;

  constructor(operation: Operation) {
    this.report = new Report();
    this.checkout = new Checkout(this.report, operation);
    this.project = new ProjectConfig(this.report, this.checkout);
    this.trunkCheck = new TrunkCheck(this.report, this.checkout, this.project);
    this.wiring = new WiringFiles(this.checkout, this.project);
    this.ownership = new Ownership(this.checkout, this.wiring);
    this.projectCheck = new ProjectCheck(this.checkout, this.project, this.trunkCheck, this.wiring, this.ownership);
    this.commit = new Commit(this.report, this.checkout, this.trunkCheck, this.wiring, this.ownership);
    this.lanes = new Lanes(this.checkout);
    this.tracker = new TrackerSetup(this.report, this.checkout, this.project);
    const lines = new OwnedLines(this.checkout, this.wiring, this.ownership);
    const claude = new ClaudeSettings(this.report, this.checkout, this.wiring, this.ownership);
    const opencode = new OpenCodeConfig(this.report, this.wiring, this.ownership);
    const fields = new ConfigFields(
      this.report,
      this.checkout,
      this.project,
      this.trunkCheck,
      this.wiring,
      this.ownership,
    );
    this.wiringPlan = new WiringPlan(
      this.report,
      this.checkout,
      this.wiring,
      this.ownership,
      lines,
      claude,
      opencode,
      fields,
    );
  }

  async execute(input: Exclude<Command, { command: 'status' }>): Promise<ExitCode> {
    const { command } = input;
    if (this.checkout.operation.checkout.common === null) fail('need a Git checkout');
    const main = this.checkout.operation.checkout.main as string;
    if (input.command === 'check') {
      this.report.diagnostic = true;
      this.trunkCheck.trunkForm = 'check';
      await this.checkout.checkMain();
      await this.ownership.readRecord();
      const { config } = await this.project.configOf(main, true, this.ownership.previousHosts);
      this.project.config = config;
      await this.projectCheck.check();
      process.stdout.write(`${JSON.stringify({ config, trunk: this.trunkCheck.trunkFacts })}\n`);
      return exits.done;
    }
    if (input.command === 'push') {
      await this.commit.push();
      return exits.done;
    }
    if (input.command === 'lane') {
      await this.lanes.lane(input.path);
      return exits.done;
    }
    if (input.command === 'remove') {
      await this.checkout.checkMain();
      await this.lanes.removeTestLane();
      return exits.done;
    }
    const opts = input.options;
    this.project.answers = opts.choice;
    this.trunkCheck.trunkAnswer = opts.trunk;
    const keyless = command === 'write' ? missingKey(opts.choice, process.env) : null;
    if (keyless !== null) fail(keyless);
    this.report.diagnostic = command === 'try';
    const { config, conversion } = await this.project.configOf(main, true, opts.hosts);
    this.project.config = config;
    this.project.teamOrder = config && !(conversion && conversion.from < 5) ? config.agents.order : null;
    const common = this.checkout.operation.checkout.common as string;
    if (command === 'write') readLocalOrder(main);
    await this.projectCheck.check(opts.setup);
    const scratch = await mkdtemp(join(tmpdir(), 'celetis-plan.'));
    try {
      if (command === 'try') {
        await this.lanes.removeTestLane();
        await this.checkout.live(['worktree', 'add', '--detach', this.checkout.testLane, 'HEAD']);
        this.checkout.cwd = join(this.checkout.testLane, this.checkout.folder);
        this.project.config = (await this.project.configOf(this.checkout.cwd, false, opts.hosts)).config;
      }
      await this.wiringPlan.plan(opts, scratch);
      if (command === 'write') {
        await this.tracker.makeLabels();
        await this.tracker.offerPriorityField(opts.priorityField);
      }
      if (command === 'write' && !isDeepStrictEqual(this.project.teamOrder, opts.hosts))
        await withLock(repositoryLayout(common).agentsLock, async () => {
          if (await removeLocalOrder(main))
            this.report.output(
              `setup: removed the local agent order of ${localOrderFile}; agents.order of ${configFile} applies on this machine\n`,
            );
          await this.wiring.writeTree();
        });
      else await this.wiring.writeTree();
      if (this.ownership.migrating) this.report.output(`setup: moved the record ${oldRecord} to ${lockFile}\n`);
      if (command === 'write') {
        const legacy = join(repositoryLayout(common).root.path, 'agents.json');
        const removed = await unlink(legacy).then(
          () => true,
          (error: NodeJS.ErrnoException) => {
            if (error.code !== 'ENOENT') throw error;
            return false;
          },
        );
        if (removed) this.report.output(`setup: removed ${legacy}; ${configFile} holds the agent order\n`);
        if (this.trunkCheck.writeTrunk) this.report.output(`setup: trunk: ${printable(this.trunkCheck.trunk)}\n`);
        const paths = await this.checkout.changedPaths();
        this.report.output(
          paths.length ? paths.map((path) => `setup: changed ${path}\n`).join('') : 'setup: no file changed\n',
        );
        if (paths.length)
          this.report.output(
            'setup: valid recorded ownership can refresh or remove manual edits within owned keys and dedicated files; unowned product content stays unchanged\n',
          );
        return exits.done;
      }
      await this.commit.commitWiring();
      const config = this.project.config as Config;
      try {
        return passOn(await runSetup(this.checkout.cwd, config, join(this.checkout.top, this.checkout.folder)));
      } finally {
        process.stdout.write(`${config.worktreeSetup ? '\n' : ''}${this.checkout.cwd}\n`);
      }
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
  }
}
