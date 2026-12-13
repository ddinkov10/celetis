import { expect, test } from 'bun:test';
import { gateStart } from './gate.ts';

const command = ['a b', '/c', '"d"'];
const bash = 'C:\\Git\\bin\\bash.exe';

test('Windows starts a native program directly', () => {
  const native = 'C:\\x\\a b.exe';
  expect(gateStart(command, { bash, native })).toEqual({ file: native, args: ['/c', '"d"'] });
});

test('Windows starts each other program through bash with the quotes of the MSYS runtime', () => {
  expect(gateStart(['./s', 'a\\\\b', '"d"'], { bash })).toEqual({
    file: bash,
    args: ['"-c"', '"exec -- \\"$@\\""', '"gate"', '"./s"', '"a\\\\\\\\b"', '"\\"d\\""'],
    argv0: 'bash',
    windowsVerbatimArguments: true,
  });
});

test('each other platform starts the command directly', () => {
  expect(gateStart(command)).toEqual({ file: 'a b', args: ['/c', '"d"'] });
});
