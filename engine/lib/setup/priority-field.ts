import { missingLevels } from '../tracker/priority.ts';

export const noField = 'the repository shows no such field, so each issue counts as Medium; setup can create it';
export const unreadFields = 'cannot read the issue fields of the repository with gh';
export const pinSteps =
  'pin the field in the GitHub settings of the account: open "Planning", "Issue fields", Priority, and the pencil of "Pin to types"; select "Issues without a type" and each issue type, then save';

export function missingOptions(options: readonly string[]): string | null {
  const missing = missingLevels(options);
  return missing.length ? `it lacks the options ${missing.join(', ')}; add them in the GitHub settings` : null;
}

export const creationWarning = (host: string, refused: boolean): string =>
  [
    refused
      ? 'GitHub refused to create the issue field Priority'
      : 'the creation of the issue field Priority failed and no read shows it, but the field can exist; run setup status before you try again',
    'only the owner of the account, or an administrator of the organization, can create it',
    `for a personal account, run gh auth refresh -h ${host} -s user`,
    `for an organization, run gh auth refresh -h ${host} -s admin:org`,
    'or create it by hand in the GitHub settings of the account: open "Planning", "Issue fields", "New field", select "Single select", name it Priority, and add the options Urgent, High, Medium, Low',
  ].join('; ');
