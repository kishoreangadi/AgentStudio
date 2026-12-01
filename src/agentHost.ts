import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { Agent } from 'node:http';
import { createConnection } from 'node:net';
import * as path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import WebSocket, { type RawData } from 'ws';
import {
  BackgroundWorkKind, ResponsePartKind, SessionStatus, SUPPORTED_PROTOCOL_VERSIONS,
  ToolCallStatus, type ChatState, type SessionChatSummary, type SessionState,
  type SessionSummary, type Snapshot
} from '@microsoft/agent-host-protocol';
import { AhpClient, type AhpTransport, type JsonRpcMessage, type TransportFrame } from '@microsoft/agent-host-protocol/client';

export type AgentStatus = 'running' | 'input' | 'idle' | 'error' | 'unknown';
export interface StudioAgent {
  id: string;
  sessionResource: string;
  title: string;
  kind: 'session' | 'subagent';
  status: AgentStatus;
  activity?: string;
  project?: string;
  provider: string;
  modifiedAt: string;
  parentId?: string;
}

export interface StudioSnapshot {
  agents: StudioAgent[];
  workspaces: StudioWorkspace[];
  warnings: string[];
  hostCount: number;
  refreshedAt: string;
  scope: 'workspace' | 'all';
}

export interface StudioWorkspace {
  id: string;
  name: string;
  directory: string;
}

export function studioWorkspace(directory: string): StudioWorkspace {
  const resolved = path.resolve(directory);
  const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
  return {
    id: `workspace:${createHash('sha256').update(key).digest('hex')}`,
    name: safeText(path.basename(resolved), 100) ?? path.parse(resolved).root,
    directory: resolved
  };
}

type EndpointAddress = { type: 'socket'; path: string } | { type: 'tcp'; host: string; port: number };
interface Endpoint {
  instanceId: string;
  token: string;
  address: EndpointAddress;
}

const execFileAsync = promisify(execFile);
const MAX_CATALOG_ENTRIES = 1_000;
const MAX_CATALOG_PAGES = 10;
const MAX_SESSIONS = 40;
const MAX_SESSION_READS = 4;
const MAX_CHATS = 80;
const HOST_READ_BUDGET_MS = 15_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeText(value: string | undefined, max = 180): string | undefined {
  const cleaned = value?.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, max) : undefined;
}

export function statusFromBits(status: number | undefined): AgentStatus {
  if (status === undefined) return 'unknown';
  if ((status & SessionStatus.InputNeeded) === SessionStatus.InputNeeded) return 'input';
  if (status & SessionStatus.Error) return 'error';
  if (status & SessionStatus.InProgress) return 'running';
  if (status & SessionStatus.Idle) return 'idle';
  return 'unknown';
}

export function resolveAgentCli(appRoot: string, executable = process.execPath, platform = process.platform): string {
  if (platform === 'win32') {
    const installed = path.join(path.dirname(executable), 'bin', 'code-tunnel.exe');
    return existsSync(installed) ? installed : 'code-tunnel.exe';
  }
  const bundled = path.join(appRoot, 'bin', 'code');
  return existsSync(bundled) ? bundled : 'code';
}

function parseEndpoints(value: unknown): { endpoints: Endpoint[]; invalid: number } {
  if (!isRecord(value) || !Array.isArray(value.endpoints)) {
    throw new Error('VS Code returned an invalid agent-host discovery response.');
  }
  const endpoints: Endpoint[] = [];
  let invalid = 0;
  for (const raw of value.endpoints) {
    if (!isRecord(raw) || raw.schemaVersion !== 2 || typeof raw.instanceId !== 'string' ||
        typeof raw.connectionToken !== 'string' || !isRecord(raw.endpoint)) {
      invalid++;
      continue;
    }
    let address: EndpointAddress | undefined;
    if (raw.endpoint.type === 'socket' && typeof raw.endpoint.path === 'string') {
      const localPipe = process.platform === 'win32'
        ? raw.endpoint.path.toLowerCase().startsWith('\\\\.\\pipe\\')
        : path.isAbsolute(raw.endpoint.path);
      if (localPipe) address = { type: 'socket', path: raw.endpoint.path };
    } else if (raw.endpoint.type === 'tcp' && typeof raw.endpoint.host === 'string' &&
      typeof raw.endpoint.port === 'number' && Number.isInteger(raw.endpoint.port) &&
      raw.endpoint.port > 0 && raw.endpoint.port <= 65535) {
      const host = raw.endpoint.host.toLowerCase();
      if (['localhost', '127.0.0.1', '::1', '0.0.0.0', '::'].includes(host)) {
        address = {
          type: 'tcp',
          host: host === 'localhost' || host === '0.0.0.0' ? '127.0.0.1' : host === '::' ? '::1' : host,
          port: raw.endpoint.port
        };
      }
    }
    if (!address) {
      invalid++;
      continue;
    }
    endpoints.push({ instanceId: raw.instanceId, token: raw.connectionToken, address });
  }
  return { endpoints, invalid };
}

async function discover(cli: string): Promise<{ endpoints: Endpoint[]; invalid: number }> {
  let stdout: string;
  try {
    ({ stdout } = await execFileAsync(cli, ['agent', 'endpoints', '--log', 'off'], {
      timeout: 8000, maxBuffer: 2_000_000, windowsHide: true
    }));
  } catch {
    throw new Error('Could not discover VS Code agent hosts. Check that VS Code 1.146 or newer is installed and its CLI is available.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stdout);
  } catch {
    throw new Error('VS Code returned an invalid agent-host discovery response.');
  }
  return parseEndpoints(parsed);
}

function bytes(data: RawData): Buffer {
  if (Buffer.isBuffer(data)) return data;
  return Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data);
}

class LocalTransport implements AhpTransport {
  private readonly queue: TransportFrame[] = [];
  private readonly waiters: { resolve(value: TransportFrame | null): void; reject(error: Error): void }[] = [];
  private ended: Error | null | undefined;
  private closing = false;

  constructor(private readonly socket: WebSocket) {
    socket.on('message', (data, binary) => {
      const dataBytes = bytes(data);
      const frame: TransportFrame = binary
        ? { kind: 'binary', data: dataBytes }
        : { kind: 'text', text: dataBytes.toString('utf8') };
      const waiter = this.waiters.shift();
      if (waiter) waiter.resolve(frame);
      else if (this.queue.length < 1024) this.queue.push(frame);
      else {
        this.finish(new Error('Agent host sent too many unprocessed events.'));
        this.socket.terminate();
      }
    });
    socket.on('error', () => this.finish(new Error('The local agent host connection failed.')));
    socket.on('close', code => this.finish(this.closing || code === 1000 ? null : new Error('The local agent host connection closed.')));
  }

  send(message: JsonRpcMessage | string): Promise<void> {
    if (this.ended !== undefined) return Promise.reject(new Error('The local agent host connection is closed.'));
    const payload = typeof message === 'string' ? message : JSON.stringify(message);
    return new Promise((resolve, reject) => this.socket.send(payload, error => {
      if (error) reject(new Error('Could not send a request to the local agent host.'));
      else resolve();
    }));
  }

  recv(): Promise<TransportFrame | null> {
    const frame = this.queue.shift();
    if (frame) return Promise.resolve(frame);
    if (this.ended instanceof Error) return Promise.reject(this.ended);
    if (this.ended === null) return Promise.resolve(null);
    return new Promise((resolve, reject) => this.waiters.push({ resolve, reject }));
  }

  close(): void {
    this.closing = true;
    this.finish(null);
    if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) this.socket.close();
  }

  private finish(error: Error | null): void {
    if (this.ended !== undefined) return;
    this.ended = error;
    for (const waiter of this.waiters.splice(0)) {
      if (error) waiter.reject(error);
      else waiter.resolve(null);
    }
  }
}

async function connect(endpoint: Endpoint): Promise<AhpClient> {
  const address = endpoint.address;
  const url = new URL(address.type === 'socket' ? 'ws://localhost/' :
    `ws://${address.host.includes(':') ? `[${address.host}]` : address.host}:${address.port}/`);
  if (endpoint.token) url.searchParams.set('tkn', endpoint.token);
  let agent: Agent | undefined;
  if (address.type === 'socket') {
    const socketPath = address.path;
    agent = new Agent();
    // VS Code can wrap HTTP requests with a proxy agent; preserve the pipe on the agent itself.
    agent.createConnection = () => createConnection(socketPath);
  }
  const socket = new WebSocket(url, {
    handshakeTimeout: 5000,
    maxPayload: 16_000_000,
    perMessageDeflate: false,
    ...(agent ? { agent } : {})
  });
  await new Promise<void>((resolve, reject) => {
    const opened = (): void => { cleanup(); resolve(); };
    const failed = (): void => { cleanup(); reject(new Error('Could not connect to a local agent host.')); };
    const cleanup = (): void => { socket.off('open', opened); socket.off('error', failed); socket.off('close', failed); };
    socket.once('open', opened);
    socket.once('error', failed);
    socket.once('close', failed);
  });
  const client = new AhpClient(new LocalTransport(socket), { requestTimeoutMs: 5000 });
  client.connect();
  try {
    await client.initialize({ clientId: `agent-studio-${randomUUID()}`, protocolVersions: SUPPORTED_PROTOCOL_VERSIONS });
    return client;
  } catch (error) {
    await client.shutdown();
    throw error;
  }
}

function matchesWorkspace(session: SessionSummary, workspaces: readonly string[]): boolean {
  if (!workspaces.length) return true;
  return (session.workingDirectories ?? []).some(directory => {
    let localPath: string;
    try { localPath = fileURLToPath(directory); } catch { return false; }
    return workspaces.some(workspace => {
      const root = path.resolve(workspace);
      const candidate = path.resolve(localPath);
      const relative = path.relative(process.platform === 'win32' ? root.toLowerCase() : root,
        process.platform === 'win32' ? candidate.toLowerCase() : candidate);
      return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
    });
  });
}

function projectName(session: SessionSummary): string | undefined {
  if (session.project?.displayName) return safeText(session.project.displayName, 100);
  const directory = session.workingDirectories?.[0];
  if (!directory) return undefined;
  try { return safeText(path.basename(fileURLToPath(directory)), 100); } catch { return undefined; }
}

function isChatState(value: Snapshot['state']): value is ChatState {
  return typeof value === 'object' && value !== null && 'turns' in value && Array.isArray(value.turns) &&
    'resource' in value && typeof value.resource === 'string' && 'status' in value && typeof value.status === 'number';
}

function isSessionState(value: Snapshot['state']): value is SessionState {
  return typeof value === 'object' && value !== null && 'chats' in value && Array.isArray(value.chats);
}

export function chatActivity(chat: ChatState): string | undefined {
  const activity = safeText(chat.activity);
  if (activity) return activity;
  const parts = chat.activeTurn?.responseParts ?? [];
  for (let index = parts.length - 1; index >= 0; index--) {
    const part = parts[index];
    if (part.kind === ResponsePartKind.ToolCall &&
        [ToolCallStatus.Streaming, ToolCallStatus.PendingConfirmation, ToolCallStatus.Running,
          ToolCallStatus.AuthRequired, ToolCallStatus.PendingResultConfirmation].includes(part.toolCall.status)) {
      return safeText(part.toolCall.intention) ?? safeText(part.toolCall.displayName);
    }
  }
  return undefined;
}

async function chatSnapshot(client: AhpClient, uri: string): Promise<ChatState> {
  const { result } = await client.subscribe(uri, { view: { turns: 0 } });
  try {
    if (!result.snapshot || !isChatState(result.snapshot.state)) {
      throw new Error('Agent host did not return a chat snapshot.');
    }
    return result.snapshot.state;
  } finally {
    await client.unsubscribe(uri);
  }
}

async function sessionSnapshot(client: AhpClient, uri: string): Promise<SessionState> {
  const { result } = await client.subscribe(uri);
  try {
    if (!result.snapshot || !isSessionState(result.snapshot.state)) {
      throw new Error('Agent host did not return a session snapshot.');
    }
    return result.snapshot.state;
  } finally {
    await client.unsubscribe(uri);
  }
}

async function readHost(endpoint: Endpoint, workspaces: readonly string[], all: boolean): Promise<{
  agents: StudioAgent[]; workspaces: StudioWorkspace[]; warnings: string[];
}> {
  const client = await connect(endpoint);
  const warnings: string[] = [];
  const deadline = performance.now() + HOST_READ_BUDGET_MS;
  try {
    const sessions: SessionSummary[] = [];
    let cursor: string | undefined;
    let pages = 0;
    let catalogTruncated = false;
    do {
      const result = await client.request('listSessions', { channel: 'ahp-root://', limit: 100, cursor });
      const remaining = MAX_CATALOG_ENTRIES - sessions.length;
      sessions.push(...result.items.slice(0, remaining));
      if (result.items.length > remaining) catalogTruncated = true;
      cursor = result.nextCursor;
      pages++;
    } while (cursor && pages < MAX_CATALOG_PAGES && sessions.length < MAX_CATALOG_ENTRIES && performance.now() < deadline);
    if (cursor || catalogTruncated) warnings.push(
      pages >= MAX_CATALOG_PAGES || sessions.length >= MAX_CATALOG_ENTRIES || catalogTruncated
        ? 'The agent host session catalog reached its page or entry limit; additional sessions were not loaded.'
        : 'The agent host session catalog was only partially loaded before the time limit.'
    );
    const availableWorkspaces = new Map<string, StudioWorkspace>();
    const unarchived = sessions.filter(session => !(session.status & SessionStatus.IsArchived));
    for (const session of unarchived) {
      for (const directory of session.workingDirectories ?? []) {
        let localPath: string;
        try { localPath = fileURLToPath(directory); } catch { continue; }
        const workspace = studioWorkspace(localPath);
        availableWorkspaces.set(workspace.id, workspace);
      }
    }
    const visible = unarchived.filter(session => all || matchesWorkspace(session, workspaces));
    visible.sort((a, b) => {
      const rank = (status: AgentStatus): number => status === 'input' ? 0 : status === 'running' ? 1 : status === 'error' ? 2 : 3;
      return rank(statusFromBits(a.status)) - rank(statusFromBits(b.status)) || b.modifiedAt.localeCompare(a.modifiedAt);
    });
    if (visible.length > MAX_SESSIONS) warnings.push(`Showing the first ${MAX_SESSIONS} sessions from one agent host.`);
    const agents: StudioAgent[] = [];
    let chatCount = 0;
    let incomplete = false;
    const selected = visible.slice(0, MAX_SESSIONS);
    const sessionReads: Promise<SessionState | undefined>[] = [];
    const startSessionRead = (index: number): void => {
      if (index >= selected.length) return;
      if (performance.now() >= deadline) {
        incomplete = true;
        sessionReads[index] = Promise.resolve(undefined);
        return;
      }
      sessionReads[index] = sessionSnapshot(client, selected[index].resource).catch(() => {
        incomplete = true;
        return undefined;
      });
    };
    for (let index = 0; index < MAX_SESSION_READS && index < selected.length; index++) startSessionRead(index);
    for (const [index, session] of selected.entries()) {
      const fullSession = await sessionReads[index];
      startSessionRead(index + MAX_SESSION_READS);
      const id = `${endpoint.instanceId}:${session.resource}`;
      const root: StudioAgent = {
        id, sessionResource: session.resource, title: safeText(session.title) ?? 'Untitled session',
        kind: 'session', status: statusFromBits(session.status), activity: safeText(session.activity),
        project: projectName(session), provider: safeText(session.provider, 80) ?? 'Unknown provider',
        modifiedAt: session.modifiedAt
      };
      agents.push(root);
      const cache = new Map<string, ChatState>();
      const requested = new Set<string>();
      const readChat = async (uri: string): Promise<ChatState | undefined> => {
        if (cache.has(uri)) return cache.get(uri);
        if (requested.has(uri)) return undefined;
        if (chatCount >= MAX_CHATS || performance.now() >= deadline) { incomplete = true; return undefined; }
        requested.add(uri);
        chatCount++;
        try {
          const chat = await chatSnapshot(client, uri);
          cache.set(uri, chat);
          return chat;
        } catch {
          incomplete = true;
          return undefined;
        }
      };
      const summaries: SessionChatSummary[] = fullSession?.chats ?? session.chats ?? [];
      const defaultChat = fullSession?.defaultChat ?? session.defaultChat;
      const primary = summaries.find(chat => chat.resource === defaultChat) ?? summaries[0];
      const ordered = [...summaries].sort((a, b) =>
        Number(b.resource === primary?.resource) - Number(a.resource === primary?.resource));
      const summariesByUri = new Map(summaries.map(summary => [summary.resource, summary]));
      const children = new Map<string, {
        name: string; chat?: ChatState; summary?: SessionChatSummary; parentUri?: string; inferred: boolean;
      }>();
      const visited = new Set<string>();
      const readBackground = async (chat: ChatState, parentUri: string | undefined, ancestors: Set<string>): Promise<void> => {
        if (visited.has(chat.resource)) return;
        visited.add(chat.resource);
        const path = new Set(ancestors);
        path.add(chat.resource);
        for (const work of chat.backgroundWork ?? []) {
          if (work.kind !== BackgroundWorkKind.Subagent) continue;
          if (path.has(work.chat) || work.chat === primary?.resource) { incomplete = true; continue; }
          if (summaries.some(item => item.resource === work.chat && item.interactivity === 'hidden')) continue;
          if ((chatCount >= MAX_CHATS || performance.now() >= deadline) && !cache.has(work.chat)) {
            incomplete = true;
            break;
          }
          const child = await readChat(work.chat);
          if (child?.interactivity === 'hidden') continue;
          const existing = children.get(work.chat);
          if (!existing) {
            children.set(work.chat, {
              name: safeText(work.label) ?? 'Subagent', chat: child, summary: summariesByUri.get(work.chat),
              parentUri, inferred: false
            });
          } else if (existing.inferred) {
            existing.parentUri = parentUri;
            existing.inferred = false;
          }
          if (child) await readBackground(child, work.chat, path);
        }
      };
      for (const summary of ordered) {
        if (summary.interactivity === 'hidden') continue;
        if ((chatCount >= MAX_CHATS || performance.now() >= deadline) && !cache.has(summary.resource)) {
          incomplete = true;
          break;
        }
        const chat = await readChat(summary.resource);
        const origin = chat?.origin ?? summary.origin;
        const status = statusFromBits(chat?.status ?? summary.status);
        const interactivity = chat?.interactivity ?? summary.interactivity;
        if (summary.resource !== primary?.resource && origin?.kind === 'tool' && interactivity !== 'hidden' &&
            (status === 'running' || status === 'input')) {
          if (!children.has(summary.resource)) {
            children.set(summary.resource, {
              name: safeText(chat?.title) ?? safeText(summary.title) ?? 'Subagent',
              chat, summary, parentUri: origin.chat, inferred: true
            });
          }
        }
        if (!chat) continue;
        if (!root.activity && (summary.resource === primary?.resource || status === 'running')) {
          root.activity = chatActivity(chat);
        }
        await readBackground(chat, children.has(chat.resource) ? chat.resource : undefined, new Set());
      }
      for (const [uri, child] of children) {
        const parentSummary = child.parentUri ? summariesByUri.get(child.parentUri) : undefined;
        const parentChat = child.parentUri ? cache.get(child.parentUri) : undefined;
        const parentOrigin = parentChat?.origin ?? parentSummary?.origin;
        const sessionParent = !child.parentUri || child.parentUri === primary?.resource ||
          (parentSummary && parentSummary.interactivity !== 'hidden' && parentChat?.interactivity !== 'hidden' &&
            parentOrigin !== undefined && parentOrigin.kind !== 'tool');
        const parentId = sessionParent ? id :
          child.parentUri && children.has(child.parentUri) ? `${id}:${child.parentUri}` : undefined;
        agents.push({
          id: `${id}:${uri}`, sessionResource: session.resource, title: child.name, kind: 'subagent',
          status: statusFromBits(child.chat?.status ?? child.summary?.status),
          activity: child.chat ? chatActivity(child.chat) : undefined,
          project: root.project, provider: root.provider, modifiedAt: child.chat?.modifiedAt ?? session.modifiedAt,
          parentId
        });
      }
    }
    if (incomplete) warnings.push('Some chat details or subagents could not be loaded; session status may be incomplete.');
    return { agents, workspaces: [...availableWorkspaces.values()], warnings };
  } finally {
    await client.shutdown();
  }
}

export async function collectStudioSnapshot(cli: string, workspaces: readonly string[], all: boolean): Promise<StudioSnapshot> {
  const discovery = await discover(cli);
  const results = await Promise.allSettled(discovery.endpoints.map(endpoint => readHost(endpoint, workspaces, all)));
  const agents: StudioAgent[] = [];
  const availableWorkspaces = new Map<string, StudioWorkspace>();
  const warnings: string[] = [];
  if (discovery.invalid) warnings.push(`${discovery.invalid} unsupported or non-local agent host endpoint(s) were skipped.`);
  for (const result of results) {
    if (result.status === 'fulfilled') {
      agents.push(...result.value.agents);
      for (const workspace of result.value.workspaces) availableWorkspaces.set(workspace.id, workspace);
      warnings.push(...result.value.warnings);
    } else {
      warnings.push('A local agent host could not be read. Its sessions are not shown.');
    }
  }
  return {
    agents, workspaces: [...availableWorkspaces.values()].sort((a, b) => a.name.localeCompare(b.name) || a.directory.localeCompare(b.directory)),
    warnings, hostCount: discovery.endpoints.length, refreshedAt: new Date().toISOString(),
    scope: all || !workspaces.length ? 'all' : 'workspace'
  };
}
