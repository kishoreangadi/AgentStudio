# Agent Studio

Agent Studio is a visual, read-only view of **existing** VS Code agent sessions. It does not create, run, pause, or orchestrate agents. The illustrated characters represent sessions and subagents reported by VS Code's local Agent Host; their actions do not represent actual conversations or handoffs.

Developed by Angadi Kishore Kumar.

## Install and open

1. Use VS Code 1.146 or later on the desktop, with the Agents window and its local Agent Host available.
2. In Extensions, choose **Extensions > Install from VSIX...** and select `agent-workflow-studio-0.3.10.vsix`. Reload VS Code if prompted.
3. Run **Agent Studio: Open** from the Command Palette, or select **Agent Studio** in the status bar.

Open the existing Agents window using **Open Agents**. The office grows to provide a workstation for each visible session or subagent; subagents are labeled on the canvas. Select a character to inspect its status, host-supplied activity, and reported parent or subagents. **Open existing session** navigates to that session in VS Code. Drag the canvas to pan, scroll or use the buttons to zoom, and use **Details** to browse the full list.

Characters animate according to their reported status: working characters type, walk near their desk, and occasionally sip coffee; linked characters may show speech bubbles. Idle characters doze, and input or error states show an expression. These actions and speech are illustrative, not evidence of actual conversations, handoffs, or other activity. Each character (fox, rabbit, panda, penguin, gorilla) uses its PNG/WebP sprite pack in `media/<character>` (frames listed in `manifest.json`); animation pauses with the studio and shows a static frame when reduced motion is enabled. Lines connect reported parent/subagent relationships.

The pause button freezes the illustrations and pauses **studio updates only**; it does not pause any agent. Refresh requests and automatic updates resume when the button is toggled again. The studio also respects the operating system's reduced-motion setting.

## What is shown

- The workspace selector keeps **This workspace** and **All workspaces**, and lists individual local working directories reported by non-archived Agent Host sessions, plus folders open in the current window. Selecting a directory shows its sessions and sessions in its subdirectories; it does not switch the VS Code window's workspace.
- The default is **This workspace**. When no local folder is open, **All workspaces** is selected and **This workspace** is disabled. Your selection is kept across refreshes, even if its sessions disappear. Workspaces absent from the host catalog are not listed; catalog limits and host failures can make the list incomplete.
- Workspace matching uses the working directories reported by the host. Sessions without a matching reported directory are only visible in the all-workspaces scope.
- Non-archived sessions appear whether working, waiting for input, idle, or in error. A status may be unknown.
- Activity, tool labels, and active subagents appear only when the host exposes them. Some providers do not supply this detail. Other providers, remote hosts, and sessions outside the local Agent Host may not appear, even if VS Code shows them elsewhere.
- The view updates about every five seconds while visible. For bounded work it reads at most 10 catalog pages and 1,000 entries, displays at most 40 sessions, and reads at most 80 chats per host; catalog and chat reads also have a time budget. A warning indicates incomplete or unavailable data.

## Privacy and protocol

The extension discovers endpoints with the local VS Code CLI, connects only to local sockets or loopback addresses, and uses the [Agent Host Protocol](https://microsoft.github.io/agent-host-protocol/) to list sessions and subscribe to session and chat snapshots. It sends no agent-control actions or Copilot model requests.

It requests zero completed turns, but the protocol permits a host to return more, including conversation content. Session snapshots may also contain configuration and other metadata. Snapshots are handled in the extension host; only projected session identifiers, titles, status, activity or tool labels, provider, project, timestamps, exposed subagent metadata, and workspace choices are sent to the webview. Workspace choices use opaque identifiers and folder names; full directory labels are used only to distinguish duplicate names. Endpoint credentials remain in memory and are not sent to the webview or intentionally logged or persisted by the extension.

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
