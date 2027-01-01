import { createDesk } from '../../channel/desk.ts';
import { createQuestions } from '../../channel/questions.ts';
import { createChief } from '../../chief/chief.ts';
import { createDecisions } from '../../chief/decisions.ts';
import { createDuty } from '../../chief/duty.ts';
import { createOperation } from '../../command/operation.ts';
import type { Config } from '../../config/core.ts';
import { createCoordinator, type RunFacts } from '../../coordinator/coordinator.ts';
import { createSession, sessionKinds } from '../../coordinator/session.ts';
import { createMessageRouter } from '../../message-router/message-router.ts';
import { services } from '../../services/services.ts';
import type { AutoRequest } from '../autostart.ts';
import type { DaemonStatus } from '../types.ts';
import type { Said } from './reply.ts';
import type { Scope } from './server.ts';

export function createSessions(
  { checkout, place, entries, autoMode }: Scope,
  autoNow: () => DaemonStatus['auto'],
  auto: (request: AutoRequest) => Promise<Said>,
) {
  const { main, common, state: layout } = place;
  const kinds = sessionKinds(layout);
  const coordinatorSession = createSession(kinds.coordinator, place, checkout);
  const chiefSession = createSession(kinds.chief, place, checkout);
  const decisions = createDecisions(layout.decisions);
  const runFacts = (): RunFacts[] =>
    [...entries.values()].map(({ handle, outcome, answer }) => ({
      id: handle.id,
      kind: handle.input.kind,
      refused: answer === 'refused',
      view: handle.view(),
      outcome,
    }));
  const desk = createDesk({
    store: createQuestions(layout.questions),
    session: chiefSession,
    runs: runFacts,
    channels: async () => (await createOperation(checkout, {}, 'main')).mainConfig?.channels,
    read: async (issue) => {
      const { mainConfig } = await createOperation(checkout, {}, 'main');
      return (await services(mainConfig as Config, main).tracker.read(issue)).data;
    },
    key: process.env.AZURE_DEVOPS_EXT_PAT,
    transport: { fetch: (url, init) => fetch(url, init), now: Date.now },
  });
  const coordinator = createCoordinator({
    session: coordinatorSession,
    runs: runFacts,
    chief: chiefSession,
    decisions,
    desk,
  });
  const chief = createChief({
    sessions: { chief: chiefSession, coordinator: coordinatorSession },
    runs: runFacts,
    decisions,
    duty: createDuty(layout.duty),
    desk,
    // A restart that will turn auto mode on again is no end of auto mode.
    auto: () => (autoMode.due === null ? autoNow() : 'on'),
    turnOn: (selection) => auto({ kind: 'auto', on: true, selection }),
  });
  const messageRouter = createMessageRouter({ main, common });
  return { desk, coordinator, chief, messageRouter };
}

export type DaemonSessions = ReturnType<typeof createSessions>;
