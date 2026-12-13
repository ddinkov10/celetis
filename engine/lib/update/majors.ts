import { crossedMajors, releaseParts, releaseSource, splitRelease, upgradeGuide } from '../release/release.ts';
import type { Part } from './offer.ts';

const tagPrefix = 'refs/tags/';

const tagOf = (ref: string): string | null =>
  ref.startsWith(tagPrefix) && releaseParts(ref.slice(tagPrefix.length)) !== null ? ref.slice(tagPrefix.length) : null;

const majorOf = (ref: string): number | undefined => releaseParts(tagOf(ref) ?? '')?.[0];

const guideLink = (major: number): string =>
  `${releaseSource.replace(/\.git$/, '')}/blob/v${major}.0.0/${upgradeGuide(major)}`;

export function majorStop(parts: readonly Part[]): string | null {
  const ordered = [
    ...parts.filter((part) => part.part !== 'engine'),
    ...parts.filter((part) => part.part === 'engine'),
  ];
  const held = ordered.flatMap((part) => {
    const tag = 'ref' in part ? tagOf(part.ref) : null;
    return tag === null ? [] : [{ name: part.part, tag }];
  });
  const newest = splitRelease(held.map((entry) => entry.tag));
  if (newest === null) return null;
  const list = held.map((entry) => `${entry.name} ${entry.tag}`).join(', ');
  return `update: the parts follow different major versions (${list}); run celetis update --to ${newest}`;
}

export function guideWarnings(parts: readonly Part[]): string[] {
  const engine = parts.find((part) => part.part === 'engine');
  const to = engine && 'to' in engine ? majorOf(engine.to) : undefined;
  const from = parts.flatMap((part) => ('ref' in part ? (majorOf(part.ref) ?? []) : []));
  if (to === undefined || from.length === 0) return [];
  return crossedMajors(Math.min(...from), to).map(
    (major) => `v${major} is a new major version. Read its upgrade guide first: ${guideLink(major)}`,
  );
}

export function majorNotice(parts: readonly Part[], newMajor: string | null): string[] {
  const to = newMajor === null ? undefined : releaseParts(`v${newMajor}`)?.[0];
  if (newMajor === null || to === undefined) return [];
  const engine = parts.find((part) => part.part === 'engine');
  const from = engine && 'ref' in engine ? majorOf(engine.ref) : undefined;
  // `dist-tags.latest` reaches this with no tag check, so a registry can name any major.
  const crossed = from === undefined ? [] : crossedMajors(Math.max(from, to - 100), to);
  return [
    `v${newMajor} is a new major version: celetis update --to v${newMajor}`,
    ...crossed.map((major) => `Upgrade guide: ${guideLink(major)}`),
  ];
}
