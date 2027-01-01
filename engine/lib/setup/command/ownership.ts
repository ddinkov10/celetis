import { isDeepStrictEqual } from 'node:util';
import type { Host } from '../../config/core.ts';
import { parseOldRecord, parseSetupLock, placedRecord, type SetupEntry, type SetupRecord } from '../record.ts';
import { lockFile, oldRecord } from '../wiring.ts';
import type { Checkout } from './checkout.ts';
import type { WiringFiles } from './files.ts';

export class Ownership {
  constructor(
    private readonly checkout: Checkout,
    private readonly wiring: WiringFiles,
  ) {}

  previous: SetupRecord = { files: [], entries: {} };
  owned: { files: string[]; entries: Record<string, SetupEntry[]> } = { files: [], entries: {} };
  #previousHosts: readonly Host[] | null = null;
  #migrating = false;

  get previousHosts() {
    return this.#previousHosts;
  }
  private set previousHosts(value) {
    this.#previousHosts = value;
  }
  get migrating() {
    return this.#migrating;
  }
  private set migrating(value) {
    this.#migrating = value;
  }

  async readRecord(): Promise<SetupRecord> {
    const lock = await this.wiring.text(lockFile);
    if (lock !== undefined) return placedRecord(parseSetupLock(lock, lockFile), this.checkout.folder);
    const old = await this.wiring.text(oldRecord);
    if (old === undefined) return { files: [], entries: {} };
    const { hosts, ...record } = parseOldRecord(old, oldRecord);
    this.previousHosts = hosts;
    this.migrating = true;
    return record;
  }
  claimed(path: string, entry: SetupEntry): boolean {
    return (this.previous.entries[path] ?? []).some((old) => isDeepStrictEqual(old, entry));
  }
  own(path: string, entry: SetupEntry): void {
    this.owned.entries[path] ??= [];
    this.owned.entries[path].push(entry);
  }
}
