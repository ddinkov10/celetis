window.protoFixture = (now) => {
  const ago = (minutes) => new Date(now - minutes * 60000).toISOString();
  const card = (fields) => ({
    sessionId: null, number: null, title: '', url: null, type: 'feature', agent: 'claude', step: null, gate: 'auto',
    state: 'running', since: ago(5), createdAt: ago(600), comments: 2, act: null, reason: null, urgent: false,
    assist: false, run: false, resume: false, go: true, aside: false, epic: null, pr: null, rowHold: null, ...fields,
  });
  const curve = (values) => [...Array(24 - values.length).fill(null), ...values];
  return {
    noRun: null,
    columns: {
      needs: [
        card({ sessionId: 's-188', number: '188', title: 'Make visual keeps the capture of the last round', step: 'plan', state: 'waiting', since: ago(22), url: 'https://github.com/ddinkov10/celetis/issues/188' }),
      ],
      waiting: [],
      running: [
        card({ sessionId: 's-156', number: '156', title: 'A configurable maximum of agents that work at the same time', step: 'specify', since: ago(14), diff: { files: 4, added: 212, removed: 9 }, url: 'https://github.com/ddinkov10/celetis/issues/156' }),
        card({ sessionId: 's-175', number: '175', title: 'The queue pauses at a manual gate and says why', step: 'implement', since: ago(3), diff: { files: 2, added: 31, removed: 4 }, url: 'https://github.com/ddinkov10/celetis/issues/175' }),
        card({ sessionId: 's-140', number: '140', title: 'The board shows the effort of each step', step: 'implement', agent: 'codex', since: ago(38), diff: { files: 11, added: 486, removed: 120 }, url: 'https://github.com/ddinkov10/celetis/issues/140' }),
      ],
      idle: [],
      human: [],
    },
    slots: {
      max: 3,
      waits: [
        { number: '212', title: 'A setting for the port of the board', step: 'specify', why: 'run', since: ago(2) },
        { number: '230', title: 'History keeps the reason of a stop', step: 'triage', why: 'queue', since: ago(1) },
      ],
    },
    history: null,
    flow: null,
    tracker: 'GitHub',
    grammar: 'github',
    daemon: { pid: 4242, auto: 'on' },
    agents: { claude: { available: true, cause: null }, codex: { available: true, cause: null }, opencode: { available: false, cause: 'not installed' } },
    registry: { claude: { name: 'Claude Code', short: 'Claude' }, codex: { name: 'Codex', short: 'Codex' }, opencode: { name: 'OpenCode', short: 'OpenCode' } },
    picker: { order: { schema: 1, order: ['claude', 'codex'], version: 'prototype' }, usage: { claude: null, codex: null, opencode: null }, activeHosts: ['claude', 'codex'], waits: [], error: null },
    next: { kind: 'start', host: 'claude' },
    starts: {},
    queue: { record: null, owner: null, next: null, error: null, actions: { add: true, edit: false, continue: false, retry: false } },
    terminal: { ok: true, error: null },
    coordinator: { state: 'none', kind: null, host: null, since: ago(90), turn: null, actions: ['open'], keys: [], sessionId: null, readAt: ago(0), error: null },
    source: { readAt: ago(0), error: null },
    repo: 'celetis',
    trends: {
      live: { needs: curve([0, 1, 1, 0, 1, 1, 2, 1, 1, 1]), working: curve([1, 2, 2, 3, 3, 3, 2, 3, 3, 3]), readAt: ago(0), error: null },
      delivery: { windows: null, readAt: null, error: null },
    },
    revisions: {},
  };
};
