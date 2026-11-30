# Agent Studio

Agent Studio is a visual, read-only view of **existing** VS Code agent sessions. It does not create, run, pause, or orchestrate agents. The illustrated characters represent sessions and subagents reported by VS Code's local Agent Host; they are not simulated conversations or handoffs.

## Install and open

1. Use VS Code 1.146 or later on the desktop, with the Agents window and its local Agent Host available.
2. In Extensions, choose **… → Install from VSIX…** and select `agent-workflow-studio-0.3.0.vsix`. Reload VS Code if prompted.
3. Run **Agent Studio: Open** from the Command Palette, or select **Agent Studio** in the status bar.

Open the existing Agents window using **Open Agents**. The office grows to provide a workstation for each visible session or subagent. Select a character to inspect its status, host-supplied activity, and reported parent or subagents. **Open existing session** navigates to that session in VS Code. Drag the canvas to pan, scroll or use the buttons to zoom, and use **Details** to browse the full list.

Characters animate according to their reported status, and lines connect reported parent/subagent relationships. Their motion and apparent interactions are illustrative, not evidence of actual movement, conversations, or handoffs.

The pause button freezes the illustrations and pauses **studio updates only**; it does not pause any agent. Refresh requests and automatic updates resume when the button is toggled again. The studio also respects the operating system's reduced-motion setting.

## What is shown

- The default scope is the current local workspace. Use the scope button for all local workspaces. When no local folder is open, all local workspaces are shown.
- Workspace matching uses the working directories reported by the host. Sessions without a matching reported directory are only visible in the all-workspaces scope.
- Non-archived sessions appear whether working, waiting for input, idle, or in error. A status may be unknown.
- Activity, tool labels, and active subagents appear only when the host exposes them. Some providers do not supply this detail. Other providers, remote hosts, and sessions outside the local Agent Host may not appear, even if VS Code shows them elsewhere.
- The view updates about every five seconds while visible. For bounded work it reads at most 10 catalog pages and 1,000 entries, displays at most 40 sessions, and reads at most 80 chats per host; catalog and chat reads also have a time budget. A warning indicates incomplete or unavailable data.

## Privacy and protocol

The extension discovers endpoints with the local VS Code CLI, connects only to local sockets or loopback addresses, and uses the [Agent Host Protocol](https://microsoft.github.io/agent-host-protocol/) to list sessions and subscribe to chat snapshots. It sends no agent-control actions or Copilot model requests.

It requests zero completed turns, but the protocol permits a host to return more, including conversation content. Snapshots are handled in the extension host; only projected session identifiers, titles, status, activity or tool labels, provider, project, timestamps, and exposed subagent metadata are sent to the webview. Endpoint credentials remain in memory and are not sent to the webview or intentionally logged or persisted by the extension.

If the studio reports an unavailable host or partial data, open the VS Code Agents window, check that the local Agent Host is enabled, and refresh. Switching to all workspaces can reveal sessions whose workspace metadata is missing.

## Development

With Node.js 22 installed:

```powershell
npm install
npm test
npm run check:web
npm run package
```

Press F5 in VS Code to run the extension in a development host. The extension runs on the local UI side, including when a workspace is remote; it does not connect to remote Agent Hosts.
