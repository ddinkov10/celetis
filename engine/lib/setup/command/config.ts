import { lstat } from 'node:fs/promises';
import { join } from 'node:path';
import { HostError } from '../../command/errors.ts';
import { engineReader, readConfig, readConfigText } from '../../config/config.ts';
import { type Conversion, convertConfig } from '../../config/convert.ts';
import {
  type Config,
  ConfigError,
  configErrors,
  configSchema,
  formatConfigError,
  type Host,
  parseConfigText,
  validateConfig,
} from '../../config/core.ts';
import { exits } from '../../contract/contract.ts';
import type { Choice } from '../../services/services.ts';
import { freshChoice } from '../status.ts';
import { configFile } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import { fail } from './refusal.ts';
import type { Report } from './report.ts';

export async function hasConfig(checkout: string): Promise<boolean> {
  return (
    (await lstat(join(checkout, configFile)).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    })) !== null
  );
}

export class ProjectConfig {
  constructor(
    private readonly report: Report,
    private readonly checkout: Checkout,
  ) {
    this.config = checkout.operation.mainConfig;
  }

  config: Config | null;
  answers: Choice | null = null;
  teamOrder: readonly Host[] | null = null;

  async savedConfig(): Promise<Config | null> {
    if (this.config !== null) return this.config;
    if (await hasConfig(this.checkout.cwd))
      try {
        return readConfig(this.checkout.cwd);
      } catch (error) {
        if (!(error instanceof ConfigError)) throw error;
      }
    return null;
  }
  async choice(): Promise<Choice> {
    return this.answers ?? (await this.savedConfig()) ?? freshChoice;
  }
  async configError(checkout: string, error: unknown): Promise<void> {
    if (!(error instanceof ConfigError)) throw error;
    console.error(formatConfigError(checkout, error, await engineReader(checkout)));
  }
  async configOf(
    dir: string,
    announce: boolean,
    hosts: readonly Host[] | null,
  ): Promise<{ config: Config | null; conversion: Conversion | null }> {
    if (!(await hasConfig(dir))) return { config: null, conversion: null };
    try {
      const text = readConfigText(dir);
      const conversion = convertConfig(text, hosts);
      if (conversion) {
        if (announce) {
          this.report.output(
            `setup: ${configFile}: schema ${conversion.from || 'none'}: setup converts the file to schema ${configSchema}\n`,
          );
          for (const change of conversion.changes) this.report.output(`setup: ${configFile}: ${change}\n`);
        }
        const errors = configErrors(parseConfigText(conversion.text));
        if (hosts === null && errors.some((error) => error.field.startsWith('agents'))) {
          this.report.output(`setup: ${configFile}: agents.order: setup writes it from --hosts\n`);
          return { config: null, conversion };
        }
        if (errors.length) {
          for (const error of errors) console.error(`setup: ${configFile}: ${error.field}: ${error.message}`);
          fail(`${configFile}: edit these fields by hand, then run setup again`, exits.usage);
        }
      }
      return { config: validateConfig(parseConfigText(conversion?.text ?? text)), conversion };
    } catch (error) {
      if (error instanceof ConfigError)
        throw new HostError(formatConfigError(dir, error, await engineReader(dir)), exits.usage);
      throw error;
    }
  }
  async read(checkout: string): Promise<Config> {
    try {
      return readConfig(checkout);
    } catch (error) {
      if (error instanceof ConfigError)
        throw new HostError(formatConfigError(checkout, error, await engineReader(checkout)), exits.usage);
      throw error;
    }
  }
}
