import { expect, test } from 'bun:test';
import { creationWarning, missingOptions } from './priority-field.ts';

test('missingOptions names each option that the field lacks', () => {
  expect(missingOptions(['urgent', 'Medium'])).toBe('it lacks the options High, Low; add them in the GitHub settings');
  expect(missingOptions(['Low', 'medium', 'HIGH', 'Urgent'])).toBeNull();
  expect(missingOptions([])).toContain('the options Urgent, High, Medium, Low;');
});

test('creationWarning says that nothing was made only after a refusal of GitHub', () => {
  const refused = creationWarning('github.com', true);
  const unclear = creationWarning('github.com', false);
  expect(refused).toContain('GitHub refused to create the issue field Priority');
  expect(refused).not.toContain('can exist');
  expect(unclear).toContain('the field can exist; run setup status before you try again');
  expect(unclear).not.toContain('refused');
});

test.each([true, false])(
  'creationWarning gives the scopes on the host and the steps by hand, refused: %p',
  (refused) => {
    const warning = creationWarning('ghe.example.com', refused);
    expect(warning).toContain('gh auth refresh -h ghe.example.com -s user');
    expect(warning).toContain('gh auth refresh -h ghe.example.com -s admin:org');
    for (const step of ['Planning', 'Issue fields', 'New field', 'Single select', 'Urgent, High, Medium, Low'])
      expect(warning).toContain(step);
  },
);
