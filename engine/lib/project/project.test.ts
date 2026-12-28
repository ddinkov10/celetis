import { describe, expect, test } from 'bun:test';
import { elsewhereLine, nearestRoot, otherRoots } from './project.ts';

const holding = (...folders: string[]) => {
  const asked: string[] = [];
  const has = (folder: string) => {
    asked.push(folder);
    return folders.includes(folder);
  };
  return { asked, has };
};

describe('the nearest project root', () => {
  test('a start below the project root finds the project root', () => {
    expect(nearestRoot('/r/android/app/src', '/r', holding('/r/android').has)).toBe('/r/android');
  });

  test('the nearest folder wins over the Git top level', () => {
    expect(nearestRoot('/r/android/app', '/r', holding('/r', '/r/android').has)).toBe('/r/android');
  });

  test('a config at the Git top level only gives the top', () => {
    expect(nearestRoot('/r/android/app', '/r', holding('/r').has)).toBe('/r');
  });

  test('no config gives null', () => {
    expect(nearestRoot('/r/ios', '/r', holding().has)).toBeNull();
  });

  test('the walk never reads above the Git top level', () => {
    const { asked, has } = holding('/');
    expect(nearestRoot('/r/ios/app', '/r', has)).toBeNull();
    expect(asked).toEqual(['/r/ios/app', '/r/ios', '/r']);
  });

  test('a start at the Git top level reads the top only', () => {
    const { asked, has } = holding('/r/android');
    expect(nearestRoot('/r', '/r', has)).toBeNull();
    expect(asked).toEqual(['/r']);
  });

  test.skipIf(process.platform !== 'win32')('Windows paths walk the same way', () => {
    expect(nearestRoot('C:\\r\\android\\app', 'C:\\r', holding('C:\\r\\android').has)).toBe('C:\\r\\android');
  });
});

describe('the other project roots', () => {
  test('each listed config gives its folder, sorted', () => {
    expect(otherRoots('android/.celetis.yaml\0.celetis.yaml\0')).toEqual(['', 'android']);
  });

  test('an empty listing gives none', () => {
    expect(otherRoots('')).toEqual([]);
  });
});

const [top, android, ios] =
  process.platform === 'win32' ? ['C:\\r', 'C:\\r\\android', 'C:\\r\\ios'] : ['/r', '/r/android', '/r/ios'];

describe('the stop line', () => {
  test('names the project root', () => {
    expect(elsewhereLine(top, ['android'])).toBe(
      `celetis: this folder is outside the project root ${android}; start there`,
    );
  });

  test('names each project root', () => {
    expect(elsewhereLine(top, ['android', 'ios'])).toBe(
      `celetis: this folder is outside the project root ${android} ${ios}; start there`,
    );
  });
});
