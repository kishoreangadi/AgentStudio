const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { WebSocketServer } = require('ws');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(predicate) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (predicate()) return;
    await delay(10);
  }
  assert.fail('Timed out waiting for the extension');
}

class Uri {
  constructor(parts) { Object.assign(this, { scheme: '', authority: '', path: '', query: '', fragment: '' }, parts); }
  static from(parts) { return new Uri(parts); }
  static parse(value) {
    const parsed = new URL(value);
    return new Uri({ scheme: parsed.protocol.slice(0, -1), authority: parsed.host, path: parsed.pathname, query: parsed.search.slice(1), fragment: parsed.hash.slice(1) });
  }
  static joinPath(base, ...segments) { return new Uri({ ...base, path: `${base.path}/${segments.join('/')}` }); }
  toString() { return `${this.scheme}://${this.authority}${this.path}${this.query ? `?${this.query}` : ''}`; }
}

test('monitor lifecycle coalesces refreshes and opens only known existing sessions', async () => {
  const workspace = path.resolve('tests', 'workspace');
  const otherWorkspace = `${workspace}-other`;
  const duplicateWorkspace = path.resolve('tests', 'another', 'workspace');
  let catalogItems = [
    { resource: 'ahp-session:/existing', title: 'Existing task', status: 8, workingDirectories: [pathToFileURL(workspace).href] },
    { resource: 'ahp-session:/other', title: 'Other task', status: 1, workingDirectories: [pathToFileURL(otherWorkspace).href] },
    { resource: 'ahp-session:/duplicate', title: 'Duplicate name', status: 1, workingDirectories: [pathToFileURL(duplicateWorkspace).href] }
  ];
  const methods = [];
  const server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await new Promise((resolve) => server.once('listening', resolve));
  server.on('connection', (socket) => socket.on('message', (buffer) => {
    const request = JSON.parse(buffer.toString());
    methods.push(request.method);
    if (request.id === undefined) return;
    const result = request.method === 'initialize'
      ? { protocolVersion: '1.1.0', serverSeq: 0, snapshots: [] }
      : request.method === 'subscribe'
        ? { snapshot: { resource: request.params.channel, state: { chats: [] }, fromSeq: 0 } }
        : { items: catalogItems.map(item => ({
            ...item, provider: 'fixture', createdAt: '2026-01-01T00:00:00Z', modifiedAt: '2026-01-01T00:00:00Z'
          })) };
    socket.send(JSON.stringify({ jsonrpc: '2.0', id: request.id, result }));
  }));
  const discovery = { endpoints: [{
    schemaVersion: 2, instanceId: 'host', connectionToken: 'test-token',
    endpoint: { type: 'tcp', host: '127.0.0.1', port: server.address().port }
  }] };
  let requests = 0;
  const cliCalls = [];
  let activeRequests = 0;
  let maxActiveRequests = 0;
  const originalExec = childProcess.execFile;
  childProcess.execFile = (cli, _args, _options, callback) => {
    cliCalls.push(cli);
    requests++;
    activeRequests++;
    maxActiveRequests = Math.max(maxActiveRequests, activeRequests);
    setTimeout(() => {
      activeRequests--;
      callback(null, { stdout: JSON.stringify(discovery) });
    }, 20);
  };

  const registered = new Map();
  const commands = [];
  const warnings = [];
  const posted = [];
  let onMessage;
  let onDispose;
  let onWorkspaceChange;
  let reveals = 0;
  const disposable = { dispose() {} };
  const panel = {
    visible: true,
    reveal() { reveals++; },
    dispose() { if (onDispose) onDispose(); },
    onDidDispose(callback) { onDispose = callback; return disposable; },
    onDidChangeViewState() { return disposable; },
    webview: {
      cspSource: 'vscode-webview-resource:',
      html: '',
      asWebviewUri(uri) { return uri; },
      postMessage(message) { posted.push(message); return Promise.resolve(true); },
      onDidReceiveMessage(callback) { onMessage = callback; return disposable; }
    }
  };
  const vscode = {
    Uri,
    ViewColumn: { Active: 1 },
    StatusBarAlignment: { Left: 1 },
    env: { appRoot: path.resolve('vscode-app') },
    workspace: {
      workspaceFolders: [{ uri: { scheme: 'file', fsPath: workspace } }],
      onDidChangeWorkspaceFolders(callback) { onWorkspaceChange = callback; return disposable; }
    },
    window: {
      createOutputChannel() { return { appendLine() {}, dispose() {} }; },
      createStatusBarItem() { return { show() {}, dispose() {} }; },
      createWebviewPanel() { return panel; },
      showErrorMessage(message) { warnings.push(message); return Promise.resolve(); },
      showWarningMessage(message) { warnings.push(message); return Promise.resolve(); }
    },
    commands: {
      registerCommand(name, callback) { registered.set(name, callback); return disposable; },
      executeCommand(...args) { commands.push(args); return Promise.resolve(); }
    }
  };
  const originalLoad = Module._load;
  Module._load = function(request, parent, isMain) {
    if (request === 'vscode') return vscode;
    return originalLoad.call(this, request, parent, isMain);
  };
  let extension;
  try {
    extension = require('../dist/extension');
  } finally {
    Module._load = originalLoad;
    childProcess.execFile = originalExec;
  }

  try {
    const context = { extensionUri: Uri.from({ scheme: 'file', path: '/extension' }), subscriptions: [] };
    extension.activate(context);
    registered.get('agentStudio.open')();
    registered.get('agentStudio.open')();
    assert.equal(reveals, 1);
    assert.match(panel.webview.html, /Content-Security-Policy/);
    assert.match(panel.webview.html, /Developed by Angadi Kishore Kumar/);
    const layoutScript = panel.webview.html.indexOf('/media/officeLayout.js');
    const studioScript = panel.webview.html.indexOf('/media/studio.js');
    assert.ok(layoutScript >= 0 && studioScript > layoutScript, 'the layout must load before the studio');

    const originalExists = fs.existsSync;
    try {
      fs.existsSync = () => true;
      onMessage({ type: 'ready' });
    } finally {
      fs.existsSync = originalExists;
    }
    onMessage({ type: 'refresh' });
    onMessage({ type: 'refresh' });
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length >= 2);
    assert.equal(requests, 2);
    assert.equal(maxActiveRequests, 1);
    const expectedCli = process.platform === 'win32'
      ? path.join(path.dirname(process.execPath), 'bin', 'code-tunnel.exe')
      : path.join(vscode.env.appRoot, 'bin', 'code');
    assert.equal(cliCalls[0], expectedCli);
    assert.equal(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents[0].title, 'Existing task');
    const scope = posted.filter((message) => message.type === 'scope').at(-1);
    assert.equal(scope.selected, 'current');
    assert.ok(scope.options.some((option) => option.id === 'current' && option.label === 'This workspace'));
    assert.ok(scope.options.some((option) => option.label === workspace));
    assert.ok(scope.options.some((option) => option.label === duplicateWorkspace));
    const otherOption = scope.options.find((option) => option.label === path.basename(otherWorkspace));
    assert.ok(otherOption);
    assert.equal(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.workspaces, undefined);

    onMessage({ type: 'pause', paused: true });
    onMessage({ type: 'refresh' });
    await delay(60);
    assert.equal(requests, 2);
    assert.equal(posted.at(-1).paused, true);

    onMessage({ type: 'scope', scope: 'all' });
    onMessage({ type: 'pause', paused: false });
    await waitFor(() => posted.some((message) => message.type === 'snapshot' && message.snapshot.scope === 'all'));
    assert.equal(requests, 3);

    onMessage({ type: 'openSession', sessionResource: 'ahp-session:/existing' });
    onMessage({ type: 'openSession', sessionResource: 'ahp-session:/not-known' });
    onMessage({ type: 'openAgents' });
    assert.equal(commands[0][0], 'vscode.open');
    assert.equal(commands[0][1].scheme, 'agent-host-session');
    assert.equal(commands[0][1].authority, 'ahp-session');
    assert.equal(commands[0][1].path, '/existing');
    assert.equal(commands[1][0], 'workbench.action.openAgentsWindow');
    assert.equal(warnings.length, 1);
    onMessage({ type: 'scope', scope: otherOption.id });
    await waitFor(() => requests === 4 && posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents[0]?.title === 'Other task');
    assert.deepEqual(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents.map((agent) => agent.title), ['Other task']);
    assert.equal(posted.filter((message) => message.type === 'scope').at(-1).selected, otherOption.id);

    onMessage({ type: 'scope', scope: 'untrusted-workspace' });
    assert.equal(requests, 4);
    assert.equal(warnings.length, 2);

    catalogItems = catalogItems.filter((item) => item.resource !== 'ahp-session:/other');
    onMessage({ type: 'refresh' });
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length === 5);
    assert.deepEqual(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents, []);
    assert.equal(posted.filter((message) => message.type === 'scope').at(-1).selected, otherOption.id);
    assert.ok(posted.filter((message) => message.type === 'scope').at(-1).options.some((option) => option.id === otherOption.id));

    vscode.workspace.workspaceFolders = [];
    onWorkspaceChange();
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length === 6);
    assert.equal(posted.filter((message) => message.type === 'scope').at(-1).selected, otherOption.id);
    assert.equal(posted.filter((message) => message.type === 'scope').at(-1).options.find((option) => option.id === 'current').disabled, true);
    onMessage({ type: 'scope', scope: 'all' });
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length === 7);
    assert.equal(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents.length, 2);
    onMessage({ type: 'scope', scope: scope.options.find((option) => option.label === duplicateWorkspace).id });
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length === 8);
    assert.deepEqual(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents.map((agent) => agent.title), ['Duplicate name']);
    onMessage({ type: 'scope', scope: 'all' });
    onMessage({ type: 'scope', scope: scope.options.find((option) => option.label === workspace).id });
    onMessage({ type: 'scope', scope: scope.options.find((option) => option.label === duplicateWorkspace).id });
    await waitFor(() => posted.filter((message) => message.type === 'snapshot').length === 9);
    assert.equal(requests, 10);
    assert.equal(maxActiveRequests, 1);
    assert.deepEqual(posted.filter((message) => message.type === 'snapshot').at(-1).snapshot.agents.map((agent) => agent.title), ['Duplicate name']);
    assert.ok(methods.every((method) => ['initialize', 'listSessions', 'subscribe', 'unsubscribe'].includes(method)));
  } finally {
    panel.dispose();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
