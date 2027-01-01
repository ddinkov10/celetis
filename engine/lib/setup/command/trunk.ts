import { CodeHostError } from '../../code-host/code-host.ts';
import { printable } from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import { services } from '../../services/services.ts';
import { TrackerError } from '../../tracker/tracker.ts';
import { setupTrunk } from '../../trunk/trunk.ts';
import { freshChoice } from '../status.ts';
import type { Checkout } from './checkout.ts';
import type { ProjectConfig } from './config.ts';
import { fail, fromGitHub } from './refusal.ts';
import type { Report } from './report.ts';

export class TrunkCheck {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly project: ProjectConfig,
  ) {}

  trunkAnswer: string | null = null;
  trunkForm: 'check' | 'write' = 'write';
  #trunk = '';
  #writeTrunk = false;
  #trunkFacts: { branch: string; default: string; named: string | null } | null = null;
  #ahead = 0;

  get trunk() {
    return this.#trunk;
  }
  private set trunk(value) {
    this.#trunk = value;
  }
  get writeTrunk() {
    return this.#writeTrunk;
  }
  private set writeTrunk(value) {
    this.#writeTrunk = value;
  }
  get trunkFacts() {
    return this.#trunkFacts;
  }
  private set trunkFacts(value) {
    this.#trunkFacts = value;
  }
  get ahead() {
    return this.#ahead;
  }
  private set ahead(value) {
    this.#ahead = value;
  }

  async checkTrunk(): Promise<void> {
    await this.checkout.checkMain();
    const choice = await this.project.choice();
    const { codeHost } = services(choice, this.checkout.cwd);
    const message =
      choice.landing === 'pr'
        ? `origin is not a ${codeHost.name} repository that gh can read`
        : `cannot read the default branch from ${codeHost.name}`;
    let repo: Awaited<ReturnType<typeof codeHost.repository>>;
    if (choice !== freshChoice) repo = await fromGitHub(codeHost.repository(), message);
    else
      try {
        repo = await codeHost.repository();
      } catch (first) {
        if (!(first instanceof TrackerError || first instanceof CodeHostError)) throw first;
        repo = await services({ ...freshChoice, landing: 'merge' }, this.checkout.cwd)
          .codeHost.repository()
          .catch(() => fromGitHub(Promise.reject(first), message));
      }
    const defaultBranch = repo.defaultBranch;
    const branch = await this.checkout.git(['branch', '--show-current']);
    const named = (await this.project.savedConfig())?.trunk ?? null;
    const decision = setupTrunk({
      branch,
      defaultBranch,
      named,
      answer: this.trunkAnswer,
      onOrigin: named !== null || branch === '' || branch === defaultBranch || (await this.checkout.onOrigin(branch)),
      form: this.trunkForm,
    });
    if (decision.kind === 'refused') fail(printable(decision.line), exits[decision.exit]);
    this.trunk = decision.kind === 'ask' ? decision.branch : decision.trunk;
    this.writeTrunk = decision.kind === 'wired' && decision.write;
    this.trunkFacts = { branch, default: defaultBranch, named };
    await this.checkout.live(['fetch', '-q', 'origin', this.trunk], `cannot fetch ${this.trunk} from origin`);
    if (Number(await this.checkout.git(['rev-list', '--count', `HEAD..origin/${this.trunk}`])) !== 0)
      fail(`the local ${this.trunk} is behind origin/${this.trunk} or has diverged from it; run git pull first`);
    this.ahead = Number(await this.checkout.git(['rev-list', '--count', `origin/${this.trunk}..HEAD`]));
    if (this.ahead) {
      this.report.warn(
        `the local ${this.trunk} is ${this.ahead} commit${this.ahead === 1 ? '' : 's'} ahead of origin/${this.trunk}; the push carries ${this.ahead === 1 ? 'it' : 'them'}:`,
      );
      this.report.output(
        `${await this.checkout.git(['log', '--reverse', '--format=  %s', `origin/${this.trunk}..HEAD`])}\n`,
      );
    }
  }
}
