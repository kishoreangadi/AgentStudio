import * as vscode from 'vscode';
import foxManifest from '../media/fox/manifest.json';
import gorillaManifest from '../media/gorilla/manifest.json';
import pandaManifest from '../media/panda/manifest.json';
import penguinManifest from '../media/penguin/manifest.json';
import rabbitManifest from '../media/rabbit/manifest.json';
import { collectStudioSnapshot, resolveAgentCli, studioWorkspace, type StudioWorkspace } from './agentHost';

const REFRESH_INTERVAL_MS = 5_000;

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel('Agent Studio');
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 90);
  status.text = '$(pulse) Agent Studio';
  status.tooltip = 'Open the read-only Agent Studio';
  status.command = 'agentStudio.open';
  status.show();

  let panel: vscode.WebviewPanel | undefined;

  const open = vscode.commands.registerCommand('agentStudio.open', () => {
    if (panel) {
      panel.reveal(vscode.ViewColumn.Active);
      return;
    }

    const currentPanel = vscode.window.createWebviewPanel(
      'agentStudio',
      'Agent Studio',
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')]
      }
    );
    panel = currentPanel;
    currentPanel.webview.html = getWebviewHtml(currentPanel.webview, context.extensionUri);

    let disposed = false;
    let paused = false;
    let started = false;
    let inFlight = false;
    let pending = false;
    let revision = 0;
    let selectedScope = workspaceFolders().length ? 'current' : 'all';
    let discoveredWorkspaces: StudioWorkspace[] = [];
    let knownWorkspaces = new Map<string, StudioWorkspace>();
    let knownSessions = new Set<string>();

    const post = (message: object): void => {
      if (!disposed) {
        void currentPanel.webview.postMessage(message);
      }
    };

    const postScope = (): void => {
      const selectedWorkspace = knownWorkspaces.get(selectedScope);
      const available = [...discoveredWorkspaces, ...workspaceFolders().map(studioWorkspace)];
      if (selectedWorkspace) available.push(selectedWorkspace);
      knownWorkspaces = new Map(available.map(workspace => [workspace.id, workspace]));
      const workspaces = [...knownWorkspaces.values()].sort((a, b) =>
        a.name.localeCompare(b.name) || a.directory.localeCompare(b.directory));
      const names = new Map<string, number>();
      for (const workspace of workspaces) names.set(workspace.name, (names.get(workspace.name) ?? 0) + 1);
      post({
        type: 'scope', selected: selectedScope,
        options: [
          { id: 'current', label: 'This workspace', disabled: workspaceFolders().length === 0 },
          { id: 'all', label: 'All workspaces' },
          ...workspaces.map(workspace => ({
            id: workspace.id,
            label: (names.get(workspace.name) ?? 0) > 1 ? workspace.directory : workspace.name
          }))
        ]
      });
    };

    const refresh = async (): Promise<void> => {
      if (disposed || paused) {
        return;
      }
      if (inFlight) {
        pending = true;
        return;
      }

      inFlight = true;
      const currentRevision = revision;
      try {
        const cli = resolveAgentCli(vscode.env.appRoot, process.execPath);
        let folders = selectedScope === 'all' ? [] : workspaceFolders();
        if (selectedScope !== 'current' && selectedScope !== 'all') {
          const workspace = knownWorkspaces.get(selectedScope);
          if (!workspace) {
            output.appendLine('The selected workspace is no longer available.');
            post({ type: 'error', message: 'The selected workspace is no longer available. Choose another workspace or refresh.' });
            return;
          }
          folders = [workspace.directory];
        }
        const { workspaces, ...snapshot } = await collectStudioSnapshot(
          cli,
          folders,
          selectedScope === 'all'
        );
        if (!disposed && !paused && currentRevision === revision) {
          discoveredWorkspaces = workspaces;
          postScope();
          knownSessions = new Set(snapshot.agents.map((agent) => agent.sessionResource));
          post({ type: 'snapshot', snapshot });
        }
      } catch {
        if (!disposed && !paused && currentRevision === revision) {
          knownSessions.clear();
          output.appendLine('Could not read local Agent Host sessions. Check that VS Code Agent Host is available.');
          post({
            type: 'error',
            message: 'Could not read the local Agent Host. Make sure VS Code is up to date and its agent host is available.'
          });
        }
      } finally {
        inFlight = false;
        if (pending && !disposed && !paused) {
          pending = false;
          void refresh();
        }
      }
    };

    const timer = setInterval(() => {
      if (started && currentPanel.visible && !inFlight) {
        void refresh();
      }
    }, REFRESH_INTERVAL_MS);

    const messages = currentPanel.webview.onDidReceiveMessage((message: unknown) => {
      if (!message || typeof message !== 'object' || !('type' in message)) {
        return;
      }
      const data = message as { type: unknown; paused?: unknown; scope?: unknown; sessionResource?: unknown };
      switch (data.type) {
        case 'ready':
          started = true;
          postScope();
          post({ type: 'paused', paused });
          void refresh();
          break;
        case 'refresh':
          if (!paused) {
            void refresh();
          }
          break;
        case 'pause':
          if (typeof data.paused === 'boolean') {
            paused = data.paused;
            revision++;
            pending = false;
            post({ type: 'paused', paused });
            if (!paused) {
              void refresh();
            }
          }
          break;
        case 'scope':
          if (typeof data.scope !== 'string') break;
          if ((data.scope === 'current' && workspaceFolders().length === 0) ||
              (data.scope !== 'current' && data.scope !== 'all' && !knownWorkspaces.has(data.scope))) {
            void vscode.window.showWarningMessage('This workspace is no longer available. Refresh Agent Studio.');
            postScope();
            break;
          }
          if (data.scope === selectedScope) break;
          selectedScope = data.scope;
          revision++;
          knownSessions.clear();
          postScope();
          if (!paused) {
            void refresh();
          }
          break;
        case 'openAgents':
          void vscode.commands.executeCommand('workbench.action.openAgentsWindow').then(
            undefined,
            () => void vscode.window.showErrorMessage('Could not open the VS Code Agents window.')
          );
          break;
        case 'openSession':
          if (typeof data.sessionResource === 'string' && knownSessions.has(data.sessionResource)) {
            let resource: vscode.Uri;
            try {
              resource = vscode.Uri.parse(data.sessionResource, true);
            } catch {
              void vscode.window.showWarningMessage('This session has an invalid address. Open the Agents window instead.');
              break;
            }
            if (!resource.scheme || !resource.path || resource.path === '/') {
              void vscode.window.showWarningMessage('This session has an invalid address. Open the Agents window instead.');
              break;
            }
            const query = resource.authority || resource.query || resource.fragment
              ? `session=${encodeURIComponent(resource.toString())}`
              : '';
            const link = vscode.Uri.from({
              scheme: 'agent-host-session',
              authority: resource.scheme,
              path: resource.path,
              query
            });
            void vscode.commands.executeCommand('vscode.open', link).then(
              undefined,
              () => void vscode.window.showErrorMessage('Could not open this session. Open the Agents window instead.')
            );
          } else {
            void vscode.window.showWarningMessage('This session is no longer available. Refresh Agent Studio.');
          }
          break;
      }
    });

    const visibility = currentPanel.onDidChangeViewState(() => {
      if (started && currentPanel.visible && !paused) {
        void refresh();
      }
    });
    const workspaceChange = vscode.workspace.onDidChangeWorkspaceFolders(() => {
      const hasWorkspace = workspaceFolders().length > 0;
      if (!hasWorkspace && selectedScope === 'current') selectedScope = 'all';
      revision++;
      knownSessions.clear();
      postScope();
      if (started && !paused) {
        void refresh();
      }
    });
    currentPanel.onDidDispose(() => {
      disposed = true;
      revision++;
      clearInterval(timer);
      messages.dispose();
      visibility.dispose();
      workspaceChange.dispose();
      if (panel === currentPanel) {
        panel = undefined;
      }
    });
  });

  context.subscriptions.push(open, output, status, { dispose: () => panel?.dispose() });
}

function workspaceFolders(): string[] {
  return (vscode.workspace.workspaceFolders ?? [])
    .filter((folder) => folder.uri.scheme === 'file')
    .map((folder) => folder.uri.fsPath);
}

function getWebviewHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  const asset = (name: string): string => webview.asWebviewUri(
    vscode.Uri.joinPath(extensionUri, 'media', name)
  ).toString();
  const nonce = getNonce();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource}; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${asset('studio.css')}">
  <title>Agent Studio</title>
</head>
<body data-fox-frames="${asset('fox/webp')}" data-rabbit-frames="${asset('rabbit/webp')}" data-panda-frames="${asset('panda/webp')}" data-penguin-frames="${asset('penguin/webp')}" data-gorilla-frames="${asset('gorilla/webp')}" data-desk="${asset('desk.svg')}">
  <main class="app">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
        <div><h1>Agent Studio</h1><p>YOUR AGENTS, VISUALIZED</p></div>
      </div>
      <div class="header-divider"></div>
      <div class="connection" id="connection"><span class="live-dot"></span><span id="connection-label">Connecting</span></div>
      <p class="header-description">A live view of your existing agents</p>
      <div class="header-actions">
        <select id="scope" class="button workspace-select" aria-label="Workspace" title="Choose a workspace to view">
          <option value="current">This workspace</option>
          <option value="all">All workspaces</option>
        </select>
        <button id="pause" class="button icon-button" title="Pause visual updates (does not pause agents)" aria-label="Pause visual updates">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M13 4v12"/></svg>
        </button>
        <button id="refresh" class="button subtle" title="Refresh now">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 9A6.5 6.5 0 0 0 5 5.5L3.5 7M3.5 3.5V7H7M3.5 11A6.5 6.5 0 0 0 15 14.5l1.5-1.5M16.5 16.5V13H13"/></svg><span>Refresh</span>
        </button>
        <button id="open-agents" class="button primary" aria-label="Open Agents window" title="Open the VS Code Agents window">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4.5h8A2 2 0 0 1 16 6.5v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 8h6M7 11h4"/></svg><span>Open Agents</span>
        </button>
      </div>
    </header>

    <section class="viewport" id="viewport" aria-label="Agent studio canvas">
      <div class="canvas-grid" aria-hidden="true"></div>
      <div class="canvas-caption"><span class="caption-dot"></span> AGENT WORKSPACE <span class="caption-separator">/</span> <span id="scope-caption">THIS WORKSPACE</span></div>
      <div class="world" id="world">
        <svg id="office-floor" class="office-floor" aria-hidden="true">
          <defs>
            <linearGradient id="office-fill" x1="0" x2="1" y2="1"><stop stop-color="#faf1e9"/><stop offset="1" stop-color="#e7d8d1"/></linearGradient>
            <linearGradient id="office-side" x1="0" x2="0" y2="1"><stop stop-color="#a8c0dc"/><stop offset="1" stop-color="#718cad"/></linearGradient>
            <pattern id="office-grid" width="70" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-30) skewX(30)"><path d="M70 0H0V70" fill="none" stroke="#bfa9a7" stroke-width="1.5" opacity=".38"/></pattern>
          </defs>
          <path id="office-shadow" class="office-shadow"></path>
          <path id="office-edge" fill="url(#office-side)" stroke="#718cad" stroke-width="3"></path>
          <path id="office-surface" fill="url(#office-fill)" stroke="#b2c9e2" stroke-width="6" stroke-linejoin="round"></path>
          <path id="office-tiles" fill="url(#office-grid)"></path>
          <g id="office-board" stroke-linejoin="round">
            <path d="M12 78 7 105M78 78l6 27" stroke="#8ca2ba" stroke-width="5" stroke-linecap="round"/>
            <rect x="1" y="3" width="88" height="79" rx="6" fill="#8098b1" stroke="#617c99" stroke-width="2"/>
            <rect x="5" width="80" height="74" rx="4" fill="#f7fbff" stroke="#cfdae8" stroke-width="2"/>
            <circle cx="16" cy="12" r="3" fill="#f5ba7b"/><circle cx="26" cy="12" r="3" fill="#80cbb8"/><circle cx="36" cy="12" r="3" fill="#a99de7"/>
            <path d="M20 40h16m17 0h13M43 48v12" stroke="#bdcbdc" stroke-width="2" stroke-dasharray="3 3"/>
            <rect x="11" y="30" width="24" height="18" rx="4" fill="#e1dcfb" stroke="#b7a9e7"/>
            <rect x="53" y="30" width="22" height="18" rx="4" fill="#d5f1e9" stroke="#9acfc0"/>
            <rect x="32" y="55" width="23" height="13" rx="3" fill="#ffead5" stroke="#e8c29e"/>
          </g>
          <g id="office-plant">
            <ellipse cx="31" cy="70" rx="27" ry="7" fill="#435671" opacity=".18"/>
            <path d="M19 48c-8-12-5-23 2-29 5 10 7 19 6 29m0 0C24 32 30 18 41 13c1 15-3 27-12 37m2 0c7-12 15-16 24-13-2 9-10 15-22 16" fill="#80bba1" stroke="#659c83" stroke-width="2"/>
            <path d="M17 49h32l-5 20q-11 6-22 0Z" fill="#e8b8a4" stroke="#c89180" stroke-width="2"/>
          </g>
        </svg>
        <svg id="office-links" class="office-links" aria-hidden="true"></svg>
        <div id="workstations" class="workstations"></div>
      </div>

      <div id="notice" class="notice" role="status" hidden></div>
      <div id="empty" class="empty-card" hidden>
        <div class="empty-symbol" aria-hidden="true">âœ¦</div>
        <h2 id="empty-title">No existing sessions yet</h2>
        <p id="empty-description">Agent Studio watches the agents already running in VS Code. Open Agents to get started.</p>
        <button id="empty-open" class="button primary">Open Agents</button>
      </div>

      <div class="details-dock">
        <button id="details-toggle" class="details-toggle" aria-expanded="false" aria-controls="details-panel">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 5h12M4 10h12M4 15h12M7 3v14"/></svg> Details <span id="details-count">0</span>
        </button>
        <aside id="details-panel" class="details-panel" aria-label="Agent details" hidden>
          <div class="details-header"><div><h2>Agent details</h2><p id="details-subtitle">Existing local sessions</p></div><button id="details-close" class="close-button" aria-label="Close details">Ã—</button></div>
          <div id="agent-list" class="agent-list"></div>
          <div id="selected-details" class="selected-details" hidden>
            <div class="detail-heading">SELECTED AGENT</div>
            <h3 id="selected-title"></h3>
            <div id="selected-kind" class="detail-meta"></div>
            <div class="detail-heading">CURRENT ACTIVITY</div>
            <p id="selected-activity"></p>
            <div id="selected-team" class="selected-team" hidden>
              <div class="detail-heading">RELATED AGENTS</div>
              <div id="team-list" class="team-list"></div>
            </div>
            <button id="open-session" class="button detail-open">Open existing session <span aria-hidden="true">â†—</span></button>
          </div>
          <p id="details-empty" class="details-empty">No sessions to show in this scope.</p>
          <p class="details-footnote">All character actions and speech are illustrative. Lines show parent/subagent relationships, not conversations.</p>
          <p class="details-footnote">Developed by Angadi Kishore Kumar</p>
        </aside>
      </div>

      <div class="map-card" aria-label="Studio overview">
        <div class="map-title">STUDIO MAP <span>OVERVIEW</span></div>
        <svg id="minimap" viewBox="0 0 525 415" aria-label="Mini map">
          <path id="map-island" class="map-island"></path>
          <g id="map-markers"></g><rect id="map-view" class="map-view" x="0" y="0" width="525" height="415"></rect>
        </svg>
        <div class="map-footer"><span><i></i> Agents</span><span>LIVE VIEW</span></div>
      </div>

      <div class="bottom-bar">
        <div class="legend-area">
          <div class="illustration-note">Actions &amp; speech are illustrative <span>Â·</span> Lines link parent &amp; subagent</div>
          <div class="legend"><span class="legend-title">AGENT STATUS</span><span><i class="legend-dot running"></i> Working</span><span><i class="legend-dot waiting"></i> Needs input</span><span><i class="legend-dot idle"></i> Idle</span><span><i class="legend-dot error"></i> Error</span><span><i class="legend-dot unknown"></i> Unknown</span></div>
        </div>
        <div class="canvas-hint">Drag to pan <span>â€¢</span> Scroll to zoom</div>
      </div>
      <div class="zoom-controls" aria-label="Zoom controls"><button id="zoom-out" title="Zoom out" aria-label="Zoom out">âˆ’</button><span id="zoom-label">100%</span><button id="zoom-in" title="Zoom in" aria-label="Zoom in">+</button><button id="zoom-fit" title="Fit studio" aria-label="Fit studio">âŒ—</button></div>
    </section>
  </main>
  <script nonce="${nonce}" id="sprite-manifests" type="application/json">${JSON.stringify({ fox: foxManifest, rabbit: rabbitManifest, panda: pandaManifest, penguin: penguinManifest, gorilla: gorillaManifest }).replace(/</g, '\\u003c')}</script>
  <script nonce="${nonce}" src="${asset('officeLayout.js')}"></script>
  <script nonce="${nonce}" src="${asset('spriteAnimation.js')}"></script>
  <script nonce="${nonce}" src="${asset('studio.js')}"></script>
</body>
</html>`;
}

function getNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let nonce = '';
  for (let i = 0; i < 32; i++) {
    nonce += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return nonce;
}

export function deactivate(): void {}
