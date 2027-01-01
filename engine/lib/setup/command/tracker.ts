import { labels } from '../../contract/contract.ts';
import { services } from '../../services/services.ts';
import { TrackerError } from '../../tracker/tracker.ts';
import { labelStyles, sameLabel } from '../labels.ts';
import { creationWarning, missingOptions, pinSteps, unreadFields } from '../priority-field.ts';
import { originHost } from '../status.ts';
import type { Checkout } from './checkout.ts';
import type { ProjectConfig } from './config.ts';
import { fromGitHub } from './refusal.ts';
import type { Report } from './report.ts';

export class TrackerSetup {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
    private readonly project: ProjectConfig,
  ) {}

  async makeLabels(): Promise<void> {
    const { tracker } = services(await this.project.choice(), this.checkout.cwd);
    const names = await fromGitHub(tracker.labels(), 'cannot list the labels');
    for (const name of labels) {
      const [description, color] = labelStyles[name];
      const found = names.find((existing) => sameLabel(tracker, existing, name));
      if (found !== undefined) {
        if (found !== name) this.report.warn(`the label ${found} differs in case from ${name}; setup leaves it`);
      } else {
        const made = await fromGitHub(
          tracker.createLabel({ name, description, color }),
          `cannot make the label ${name}`,
        );
        if (made) this.report.output(`setup: made the label ${name}\n`);
      }
    }
  }
  async offerPriorityField(create: boolean): Promise<void> {
    const { tracker } = services(await this.project.choice(), this.checkout.cwd);
    if (tracker.priorityOptions === undefined || tracker.createPriorityField === undefined) return;
    let options: readonly string[] | null;
    try {
      options = await tracker.priorityOptions();
    } catch (error) {
      if (!(error instanceof TrackerError)) throw error;
      return this.report.warn(`${unreadFields}${create ? '; setup did not create the issue field Priority' : ''}`);
    }
    if (options !== null) {
      const problem = missingOptions(options);
      if (problem !== null) this.report.warn(`issue field Priority: ${problem}`);
      return;
    }
    if (!create) return;
    try {
      await tracker.createPriorityField();
    } catch (error) {
      if (!(error instanceof TrackerError)) throw error;
      const now = await tracker.priorityOptions().catch((again: unknown) => {
        if (!(again instanceof TrackerError)) throw again;
        return null;
      });
      if (now !== null) return this.report.output(`setup: the issue field Priority is there now; ${pinSteps}\n`);
      process.stderr.write(error.stderr ?? `${error.text}\n`);
      return this.report.warn(creationWarning((await originHost(this.checkout.cwd)) ?? 'github.com', error.refused));
    }
    this.report.output(`setup: made the issue field Priority\nsetup: ${pinSteps}\n`);
  }
}
