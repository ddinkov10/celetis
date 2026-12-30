import type { z } from 'zod';
import { localOrder } from '../agent/order.ts';
import { usageRecord } from '../agent/usage.ts';
import { attemptEntry } from '../attempt/attempt.ts';
import { commitLine, issueLine, sample } from '../board-read/trend-lines.ts';
import { dispatchRecord, historicalRecords } from '../capability/dispatch-record.ts';
import { questionsShape } from '../channel/questions.ts';
import { decisionsShape } from '../chief/decisions.ts';
import { dutyShape } from '../chief/duty.ts';
import { coordinatorShape } from '../coordinator/coordinator.ts';
import { chiefShape } from '../coordinator/session.ts';
import { dueRecord } from '../daemon/handover.ts';
import { daemonIdentity } from '../daemon/types.ts';
import { taskState } from '../handoff/state.ts';
import { attemptFile, eventsFile, failuresFile, retriesFile } from '../host/claude/usage.ts';
import { sequenceRecord } from '../host/codex/usage.ts';
import { mailFile, sessionFile, toldFile } from '../message-router/mail.ts';
import { recordShape } from '../package/package.ts';
import { historicalSchemas } from '../queue/queue.ts';
import { queueRecord, queueRecordSchema3, queueRecordSchema4 } from '../queue/types.ts';
import { barrierFile } from '../run/activities.ts';
import { quotaRecovery, quotaRecovery2 } from '../run/quota-recovery.ts';
import { legacy, runRecord } from '../run/record.ts';
import { sessionRecord, sessionRecord1, sessionRecord2 } from '../run/session.ts';
import { stepEndRecord } from '../run/step-end.ts';
import { entry } from '../state/lines.ts';
import { ownerBlob } from '../state/owner.ts';

export const records: Readonly<Record<string, z.ZodType>> = {
  'queue 5': queueRecord,
  'queue 4': queueRecordSchema4,
  'queue 3': queueRecordSchema3,
  'queue 2': historicalSchemas[2],
  'queue 1': historicalSchemas[1],
  'run 5': runRecord,
  'run 3': legacy[3],
  'run 2': legacy[2],
  'session 3': sessionRecord,
  'session 2': sessionRecord2,
  'session 1': sessionRecord1,
  'step-end': stepEndRecord,
  'quota-recovery 4': quotaRecovery,
  'quota-recovery 2': quotaRecovery2,
  'attempt 1': attemptEntry,
  'usage 1': usageRecord,
  'claude-attempt 1': attemptFile,
  'claude-events 1': eventsFile,
  'claude-failures 1': failuresFile,
  'claude-retries 1': retriesFile,
  'codex-sequence 1': sequenceRecord,
  'dispatch 4': dispatchRecord,
  'dispatch 3': historicalRecords[3],
  'dispatch 2': historicalRecords[2],
  'dispatch 1': historicalRecords[1],
  'plan-task': taskState,
  'coordinator 2': coordinatorShape,
  'chief 1': chiefShape,
  'channel-questions 1': questionsShape,
  'decisions 1': decisionsShape,
  'chief-duty 1': dutyShape,
  'daemon 1': daemonIdentity,
  'daemon-successor': dueRecord,
  'lock-owner': ownerBlob,
  'log-line': entry,
  'trend-sample': sample,
  'trend-commit': commitLine,
  'trend-issue': issueLine,
  'start-barrier': barrierFile,
  'installed-package': recordShape,
  'router-session 1': sessionFile,
  'router-mail 1': mailFile,
  'router-told 1': toldFile,
  'local-order': localOrder,
};
