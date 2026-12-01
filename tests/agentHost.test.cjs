const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const { randomUUID } = require('node:crypto');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { WebSocketServer } = require('ws');

let discovery = { endpoints: [] };
let discoveryFailure = false;
const originalExecFile = childProcess.execFile;
childProcess.execFile = (_cli, _args, _options, callback) => {
  if (discoveryFailure) {
    process.nextTick(() => callback(new Error('private discovery failure')));
  } else {
    process.nextTick(() => callback(null, { stdout: JSON.stringify(discovery) }));
  }
};
const { chatActivity, collectStudioSnapshot, statusFromBits } = require('../dist/agentHost');
childProcess.execFile = originalExecFile;

const time = '2026-01-01T00:00:00.000Z';
const workspace = path.resolve('tests', 'workspace');
const directory = pathToFileURL(path.join(workspace, 'project')).href;
const otherDirectory = pathToFileURL(`${workspace}-other`).href;
const secret = 'fixture-bearer-token';

function session(resource, title, status, workingDirectory, extra = {}) {
  return {
    resource, title, status, provider: 'fixture-provider',
    createdAt: time, modifiedAt: time,
    workingDirectories: [workingDirectory], ...extra
  };
}

function chat(resource, extra = {}) {
  return { resource, title: 'Chat', status: 8, modifiedAt: time, turns: [], ...extra };
}

async function mockHost(sessions, chats, useSocket = false, sessionStates = {}, options = {}) {
  const methods = [];
  const catalog = new Map();
  let activeSessionReads = 0;
  let maxSessionReads = 0;
  const socketPath = process.platform === 'win32'
    ? `\\\\.\\pipe\\agent studio-${randomUUID()}`
    : path.join(os.tmpdir(), `agent studio-${randomUUID()}.sock`);
  const httpServer = useSocket ? http.createServer() : undefined;
  const server = httpServer
    ? new WebSocketServer({ server: httpServer })
    : new WebSocketServer({ host: '127.0.0.1', port: 0 });
  if (httpServer) {
    await new Promise((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(socketPath, resolve);
    });
  } else {
    await new Promise((resolve) => server.once('listening', resolve));
  }
  server.on('connection', (socket, request) => {
    assert.equal(new URL(request.url, 'http://localhost').searchParams.get('tkn'), secret);
    socket.on('message', (buffer) => {
      const request = JSON.parse(buffer.toString());
      methods.push(request);
      if (request.id === undefined) return;
      let result;
      if (request.method === 'initialize') {
        result = { protocolVersion: '1.1.0', serverSeq: 0, snapshots: [] };
      } else if (request.method === 'listSessions') {
        result = typeof sessions === 'function' ? sessions(request.params) : { items: sessions };
        for (const item of result.items) catalog.set(item.resource, item);
      } else if (request.method === 'subscribe') {
        const channel = request.params.channel;
        const state = Object.prototype.hasOwnProperty.call(sessionStates, channel)
          ? sessionStates[channel]
          : chats[channel] ?? (catalog.has(channel) ? {
            ...catalog.get(channel), lifecycle: 'ready', activeClients: [],
            chats: catalog.get(channel).chats ?? []
          } : undefined);
        if (!state) {
          socket.send(JSON.stringify({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Unavailable' } }));
          return;
        }
        result = { snapshot: { resource: channel, state, fromSeq: 0 } };
      } else {
        socket.send(JSON.stringify({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Unavailable' } }));
        return;
      }
      const reply = JSON.stringify({ jsonrpc: '2.0', id: request.id, result });
      if (request.method === 'subscribe' && catalog.has(request.params.channel) && options.sessionDelayMs) {
        activeSessionReads++;
        maxSessionReads = Math.max(maxSessionReads, activeSessionReads);
        setTimeout(() => { activeSessionReads--; socket.send(reply); }, options.sessionDelayMs);
      } else {
        socket.send(reply);
      }
    });
  });
  const endpoint = {
    schemaVersion: 2, instanceId: 'fixture-host', connectionToken: secret,
    endpoint: httpServer
      ? { type: 'socket', path: socketPath }
      : { type: 'tcp', host: '127.0.0.1', port: server.address().port }
  };
  return {
    endpoint, methods,
    get maxSessionReads() { return maxSessionReads; },
    async close() {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      if (httpServer) await new Promise((resolve, reject) => httpServer.close((error) => error ? reject(error) : resolve()));
    }
  };
}

test('status flags preserve input and promoted error states', () => {
  assert.equal(statusFromBits(1 | 32), 'idle');
  assert.equal(statusFromBits(8 | 32), 'running');
  assert.equal(statusFromBits(24 | 32), 'input');
  assert.equal(statusFromBits(8 | 2), 'error');
  assert.equal(statusFromBits(undefined), 'unknown');
});

test('activity prefers host activity and ignores finished tool calls', () => {
  assert.equal(chatActivity(chat('ahp-chat:/a', {
    activity: '  Reviewing\n files  ',
    activeTurn: { responseParts: [{ kind: 'toolCall', toolCall: { status: 'running', intention: 'Other' } }] }
  })), 'Reviewing files');
  assert.equal(chatActivity(chat('ahp-chat:/a', {
    activeTurn: { responseParts: [{ kind: 'toolCall', toolCall: { status: 'completed', intention: 'Old task' } }] }
  })), undefined);
});

test('connects to a local socket when VS Code wraps HTTP requests with a proxy agent', async () => {
  const host = await mockHost([session('ahp-session:/one', 'Existing session', 8, directory)], {}, true);
  discovery = { endpoints: [host.endpoint] };
  const originalRequest = http.request;
  let requestsWrapped = 0;
  http.request = function (options, ...args) {
    requestsWrapped++;
    const originalAgent = options.agent;
    const proxyAgent = new http.Agent();
    proxyAgent.createConnection = (...connectionArgs) => {
      if (originalAgent) return originalAgent.createConnection(...connectionArgs);
      const socket = new net.Socket();
      process.nextTick(() => socket.destroy(Object.assign(new Error('Proxy agent replaced the socket'), { code: 'ECONNREFUSED' })));
      return socket;
    };
    return originalRequest.call(this, { ...options, agent: proxyAgent }, ...args);
  };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.ok(requestsWrapped > 0);
    assert.deepEqual(snapshot.warnings, []);
    assert.deepEqual(snapshot.agents.map((agent) => agent.title), ['Existing session']);
  } finally {
    http.request = originalRequest;
    await host.close();
  }
});

test('projects real local sessions and exposed subagents using only read requests', async () => {
  const main = 'ahp-chat:/main';
  const child = 'ahp-chat:/child';
  const grandchild = 'ahp-chat:/grandchild';
  const hidden = 'ahp-chat:/hidden';
  const sessions = [
    session('ahp-session:/one', 'Existing session', 8, directory, {
      defaultChat: main,
      chats: [{ resource: main, title: 'Main' }, { resource: hidden, title: 'Private', interactivity: 'hidden' }]
    }),
    session('ahp-session:/outside', 'Other workspace', 1, otherDirectory),
    session('ahp-session:/archived', 'Archived', 1 | 64, directory)
  ];
  const chats = {
    [main]: chat(main, {
      turns: [{ privateTranscript: 'fixture transcript should not be projected' }],
      activeTurn: { responseParts: [
        { kind: 'toolCall', toolCall: { status: 'running', intention: 'Indexing \n documents' } }
      ] },
      backgroundWork: [
        { kind: 'subagent', id: 'one', label: 'Analysis worker', chat: child, startedAt: time },
        { kind: 'subagent', id: 'two', label: 'Hidden worker', chat: hidden, startedAt: time }
      ]
    }),
    [child]: chat(child, {
      status: 24, activity: 'Waiting for approval',
      backgroundWork: [{ kind: 'subagent', id: 'three', label: 'Nested worker', chat: grandchild, startedAt: time }]
    }),
    [grandchild]: chat(grandchild, { activity: 'Running checks' }),
    [hidden]: chat(hidden, { interactivity: 'hidden', activity: 'Private work' })
  };
  const host = await mockHost(sessions, chats);
  discovery = { endpoints: [{ ...host.endpoint, endpoint: { ...host.endpoint.endpoint, host: 'localhost' } }] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.equal(snapshot.scope, 'workspace');
    assert.equal(snapshot.hostCount, 1);
    assert.deepEqual(snapshot.warnings, []);
    assert.deepEqual(snapshot.agents.map((agent) => [agent.title, agent.kind, agent.status, agent.activity]), [
      ['Existing session', 'session', 'running', 'Indexing documents'],
      ['Analysis worker', 'subagent', 'input', 'Waiting for approval'],
      ['Nested worker', 'subagent', 'running', 'Running checks']
    ]);
    assert.equal(snapshot.agents[1].parentId, snapshot.agents[0].id);
    assert.equal(snapshot.agents[2].parentId, snapshot.agents[1].id);
    assert.equal(snapshot.agents[1].sessionResource, snapshot.agents[0].sessionResource);
    assert.ok(!JSON.stringify(snapshot).includes(secret));
    assert.ok(!JSON.stringify(snapshot).includes('fixture transcript'));
    assert.ok(!host.methods.some((request) => request.params?.channel === hidden));
    assert.ok(host.methods.every((request) => ['initialize', 'listSessions', 'subscribe', 'unsubscribe'].includes(request.method)));
    assert.ok(host.methods.filter((request) => request.method === 'subscribe' && request.params.channel.startsWith('ahp-chat:'))
      .every((request) => request.params.view.turns === 0));

    const all = await collectStudioSnapshot('fixture-cli', [workspace], true);
    assert.equal(all.scope, 'all');
    assert.ok(all.agents.some((agent) => agent.title === 'Other workspace'));
    assert.ok(!all.agents.some((agent) => agent.title === 'Archived'));
  } finally {
    await host.close();
  }
});

test('discovers active tool-spawned subagents from the full session chat catalog', async () => {
  const resource = 'ahp-session:/one';
  const main = 'ahp-chat:/main';
  const child = 'ahp-chat:/child';
  const grandchild = 'ahp-chat:/grandchild';
  const finished = 'ahp-chat:/finished';
  const activeOrphan = 'ahp-chat:/active-orphan';
  const hidden = 'ahp-chat:/hidden';
  const childOrigin = { kind: 'tool', chat: main, toolCallId: 'spawn-child' };
  const grandchildOrigin = { kind: 'tool', chat: child, toolCallId: 'spawn-grandchild' };
  const orphanOrigin = { kind: 'tool', chat: finished, toolCallId: 'spawn-orphan' };
  const sessions = [session(resource, 'Existing session', 8, directory, {
    defaultChat: main, chats: [{ resource: main, title: 'Main' }]
  })];
  const sessionStates = {
    [resource]: {
      lifecycle: 'ready', activeClients: [], defaultChat: main,
      chats: [
        { resource: main, title: 'Main', status: 8, modifiedAt: time },
        { resource: child, title: 'Research worker', status: 8, modifiedAt: time, origin: childOrigin, interactivity: 'read-only' },
        { resource: grandchild, title: 'Nested worker', status: 24, modifiedAt: time, origin: grandchildOrigin, interactivity: 'read-only' },
        { resource: finished, title: 'Finished worker', status: 1, modifiedAt: time, origin: childOrigin },
        { resource: activeOrphan, title: 'Orphan worker', status: 8, modifiedAt: time, origin: orphanOrigin },
        { resource: hidden, title: 'Hidden worker', status: 8, modifiedAt: time, origin: childOrigin, interactivity: 'hidden' }
      ]
    }
  };
  const chats = {
    [main]: chat(main),
    [child]: chat(child, { title: 'Research worker', origin: childOrigin, interactivity: 'read-only', activity: 'Checking files' }),
    [grandchild]: chat(grandchild, { title: 'Nested worker', origin: grandchildOrigin, interactivity: 'read-only', status: 24 }),
    [finished]: chat(finished, { title: 'Finished worker', origin: childOrigin, status: 1 }),
    [activeOrphan]: chat(activeOrphan, { title: 'Orphan worker', origin: orphanOrigin }),
    [hidden]: chat(hidden, { origin: childOrigin, interactivity: 'hidden' })
  };
  const host = await mockHost(sessions, chats, false, sessionStates);
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.deepEqual(snapshot.warnings, []);
    assert.deepEqual(snapshot.agents.map((agent) => [agent.title, agent.kind, agent.status]), [
      ['Existing session', 'session', 'running'],
      ['Research worker', 'subagent', 'running'],
      ['Nested worker', 'subagent', 'input'],
      ['Orphan worker', 'subagent', 'running']
    ]);
    assert.equal(snapshot.agents[1].activity, 'Checking files');
    assert.equal(snapshot.agents[1].parentId, snapshot.agents[0].id);
    assert.equal(snapshot.agents[2].parentId, snapshot.agents[1].id);
    assert.equal(snapshot.agents[3].parentId, undefined);
    assert.ok(host.methods.some((request) => request.method === 'subscribe' && request.params.channel === resource));
    assert.ok(!host.methods.some((request) => request.params?.channel === hidden));
  } finally {
    await host.close();
  }
});

test('discovers workspace choices outside the selected scope and filters a chosen directory', async () => {
  const archivedDirectory = pathToFileURL(`${workspace}-archived`).href;
  const secondaryDirectory = pathToFileURL(`${workspace}-secondary`).href;
  const sessions = [
    session('ahp-session:/current', 'Current', 1, directory),
    session('ahp-session:/other', 'Other', 1, otherDirectory, {
      workingDirectories: [otherDirectory, otherDirectory, secondaryDirectory]
    }),
    session('ahp-session:/archived', 'Archived', 65, archivedDirectory),
    session('ahp-session:/remote', 'Remote', 1, 'vscode-remote://host/project')
  ];
  const host = await mockHost(sessions, {});
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.deepEqual(snapshot.agents.map((agent) => agent.title), ['Current']);
    assert.equal(snapshot.workspaces.length, 3);
    const other = snapshot.workspaces.find((item) => item.directory === `${workspace}-other`);
    assert.ok(other);
    assert.ok(!other.id.includes(workspace));
    const selected = await collectStudioSnapshot('fixture-cli', [other.directory], false);
    assert.deepEqual(selected.agents.map((agent) => agent.title), ['Other']);
    assert.equal(selected.workspaces.find((item) => item.directory === other.directory).id, other.id);
  } finally {
    await host.close();
  }
});

test('preserves reported worker status when session and child snapshots are unavailable', async () => {
  const resource = 'ahp-session:/one';
  const main = 'ahp-chat:/main';
  const worker = 'ahp-chat:/worker';
  const origin = { kind: 'tool', chat: main, toolCallId: 'spawn-worker' };
  const sessions = [session(resource, 'Existing session', 8, directory, {
    defaultChat: main,
    chats: [
      { resource: main, title: 'Main', status: 8 },
      { resource: worker, title: 'Reported worker', status: 8, origin }
    ]
  })];
  const host = await mockHost(sessions, { [main]: chat(main) }, false, { [resource]: null });
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.ok(snapshot.warnings.some((warning) => warning.includes('could not be loaded')));
    assert.deepEqual(snapshot.agents.map((agent) => [agent.title, agent.status]), [
      ['Existing session', 'running'], ['Reported worker', 'running']
    ]);
    assert.equal(snapshot.agents[1].parentId, snapshot.agents[0].id);
  } finally {
    await host.close();
  }
});

test('reads full sessions concurrently while keeping host requests bounded', async () => {
  const sessions = Array.from({ length: 10 }, (_, index) =>
    session(`ahp-session:/${index}`, `Session ${index}`, 1, directory));
  const host = await mockHost(sessions, {}, false, {}, { sessionDelayMs: 20 });
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.deepEqual(snapshot.agents.map((agent) => agent.title), sessions.map((item) => item.title));
    assert.ok(host.maxSessionReads > 1 && host.maxSessionReads <= 4);
    assert.deepEqual(snapshot.warnings, []);
  } finally {
    await host.close();
  }
});

test('reports incomplete chat data and session limits without fabricating activity', async () => {
  const sessions = Array.from({ length: 42 }, (_, index) =>
    session(`ahp-session:/${index}`, `Session ${index}`, 1, index === 41 ? otherDirectory : directory, index === 0
      ? { chats: [{ resource: 'ahp-chat:/missing', title: 'Missing' }] }
      : {})
  );
  const host = await mockHost(sessions, {});
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.equal(snapshot.agents.length, 40);
    assert.ok(snapshot.warnings.some((warning) => warning.includes('first 40')));
    assert.ok(snapshot.warnings.some((warning) => warning.includes('could not be loaded')));
    assert.equal(snapshot.agents.find((agent) => agent.title === 'Session 0').activity, undefined);
    assert.ok(snapshot.workspaces.some((item) => item.directory === `${workspace}-other`));
  } finally {
    await host.close();
  }
});

test('bounds subagent discovery when a host reports excessive background work', async () => {
  const main = 'ahp-chat:/main';
  const work = Array.from({ length: 100 }, (_, index) => ({
    kind: 'subagent', id: String(index), label: `Worker ${index}`,
    chat: `ahp-chat:/worker-${index}`, startedAt: time
  }));
  const host = await mockHost(
    [session('ahp-session:/one', 'Session', 8, directory, { chats: [{ resource: main, title: 'Main' }] })],
    { [main]: chat(main, { backgroundWork: work }) }
  );
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.equal(host.methods.filter((request) => request.method === 'subscribe' && request.params.channel.startsWith('ahp-chat:')).length, 80);
    assert.equal(snapshot.agents.length, 80);
    assert.ok(snapshot.warnings.some((warning) => warning.includes('could not be loaded')));
  } finally {
    await host.close();
  }
});

test('reports a partial catalog when the host returns many small pages', async () => {
  const host = await mockHost((params) => {
    const index = Number(params.cursor || 0);
    return {
      items: [session(`ahp-session:/${index}`, `Session ${index}`, 1, directory)],
      nextCursor: String(index + 1)
    };
  }, {});
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.equal(snapshot.agents.length, 10);
    assert.equal(host.methods.filter((request) => request.method === 'listSessions').length, 10);
    assert.ok(snapshot.warnings.some((warning) => warning.includes('catalog') && warning.includes('limit')));
  } finally {
    await host.close();
  }
});

test('does not display sessions beyond the catalog entry limit', async () => {
  const sessions = Array.from({ length: 1_000 }, (_, index) =>
    session(`ahp-session:/${index}`, `Session ${index}`, 1, directory)
  );
  sessions.push(session('ahp-session:/beyond', 'Beyond limit', 24, directory));
  const host = await mockHost(sessions, {});
  discovery = { endpoints: [host.endpoint] };
  try {
    const snapshot = await collectStudioSnapshot('fixture-cli', [workspace], false);
    assert.ok(!snapshot.agents.some((agent) => agent.title === 'Beyond limit'));
    assert.ok(snapshot.warnings.some((warning) => warning.includes('catalog') && warning.includes('limit')));
  } finally {
    await host.close();
  }
});

test('skips non-local endpoints and surfaces discovery failures without leaking details', async () => {
  discovery = { endpoints: [{
    schemaVersion: 2, instanceId: 'remote', connectionToken: secret,
    endpoint: { type: 'tcp', host: 'example.com', port: 80 }
  }] };
  const snapshot = await collectStudioSnapshot('fixture-cli', [], false);
  assert.equal(snapshot.hostCount, 0);
  assert.equal(snapshot.scope, 'all');
  assert.match(snapshot.warnings[0], /non-local/);
  assert.ok(!JSON.stringify(snapshot).includes(secret));

  discoveryFailure = true;
  try {
    await assert.rejects(collectStudioSnapshot('fixture-cli', [], false), (error) => {
      assert.match(error.message, /Could not discover/);
      assert.ok(!error.message.includes('private discovery failure'));
      return true;
    });
  } finally {
    discoveryFailure = false;
  }
});
