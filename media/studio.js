(() => {
  const vscode = acquireVsCodeApi();
  const { layoutOffice } = window.AgentStudioLayout;
  const { spritePose } = window.AgentStudioSprites;
  const byId = (id) => document.getElementById(id);
  const manifests = JSON.parse(byId('sprite-manifests').textContent);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const elements = {
    viewport: byId('viewport'), world: byId('world'), floor: byId('office-floor'),
    floorShadow: byId('office-shadow'), floorEdge: byId('office-edge'),
    floorSurface: byId('office-surface'), floorTiles: byId('office-tiles'),
    board: byId('office-board'), plant: byId('office-plant'),
    links: byId('office-links'), workstations: byId('workstations'),
    connection: byId('connection'), connectionLabel: byId('connection-label'),
    scope: byId('scope'), scopeCaption: byId('scope-caption'), pause: byId('pause'),
    refresh: byId('refresh'), notice: byId('notice'), empty: byId('empty'),
    emptyTitle: byId('empty-title'), emptyDescription: byId('empty-description'),
    detailsToggle: byId('details-toggle'), detailsPanel: byId('details-panel'),
    detailsCount: byId('details-count'), detailsSubtitle: byId('details-subtitle'),
    agentList: byId('agent-list'), selectedDetails: byId('selected-details'),
    selectedTitle: byId('selected-title'), selectedKind: byId('selected-kind'),
    selectedActivity: byId('selected-activity'), selectedTeam: byId('selected-team'),
    teamList: byId('team-list'), detailsEmpty: byId('details-empty'),
    openSession: byId('open-session'), map: byId('minimap'), mapIsland: byId('map-island'),
    mapMarkers: byId('map-markers'), mapView: byId('map-view'), zoomLabel: byId('zoom-label')
  };
  const characters = ['fox', 'rabbit', 'panda', 'penguin', 'gorilla'];
  const frameBases = Object.fromEntries(characters.map((character) => [character, document.body.dataset[`${character}Frames`]]));
  const statusLabels = { running: 'Working', input: 'Needs input', idle: 'Idle', error: 'Error', unknown: 'Status unavailable' };
  const state = {
    snapshot: null, error: '', spriteError: '', paused: false, scope: 'current', scopeOptions: null,
    selectedId: null, zoom: 1, panX: 0, panY: 0, dragging: null,
    artById: new Map(), stations: new Map(), order: [], layout: layoutOffice([])
  };

  function statusOf(agent) {
    return Object.prototype.hasOwnProperty.call(statusLabels, agent.status) ? agent.status : 'unknown';
  }

  function assignArt(agents) {
    const ids = new Set(agents.map((agent) => agent.id));
    for (const id of state.artById.keys()) {
      if (!ids.has(id)) state.artById.delete(id);
    }
    const counts = characters.map(() => 0);
    for (const index of state.artById.values()) counts[index]++;
    for (const agent of agents) {
      if (!state.artById.has(agent.id)) {
        const index = counts.indexOf(Math.min(...counts));
        state.artById.set(agent.id, index);
        counts[index]++;
      }
    }
  }

  function setDetailsOpen(open) {
    elements.detailsPanel.hidden = !open;
    elements.detailsToggle.setAttribute('aria-expanded', String(open));
  }

  function selectAgent(id, openDetails) {
    state.selectedId = id;
    if (openDetails) setDetailsOpen(true);
    renderAgents();
    revealAgent(id);
  }

  function createStation(id) {
    const node = document.createElement('div');
    node.className = 'workstation';
    node.dataset.agentId = id;

    const desk = document.createElement('img');
    desk.className = 'station-desk';
    desk.src = document.body.dataset.desk;
    desk.alt = '';
    desk.draggable = false;
    const glow = document.createElement('span');
    glow.className = 'screen-glow';
    glow.setAttribute('aria-hidden', 'true');

    const avatar = document.createElement('button');
    avatar.type = 'button';
    avatar.className = 'avatar';
    avatar.dataset.agentId = id;
    avatar.title = 'Show agent details';
    avatar.addEventListener('click', () => selectAgent(id, true));

    const label = document.createElement('span');
    label.className = 'avatar-label';
    const dot = document.createElement('i');
    dot.className = 'avatar-status';
    const name = document.createElement('span');
    name.className = 'name';
    const kind = document.createElement('span');
    kind.className = 'avatar-kind';
    kind.textContent = 'Subagent';
    kind.hidden = true;
    label.append(dot, name, kind);

    const entrance = document.createElement('span');
    entrance.className = 'avatar-entrance';
    const shadow = document.createElement('span');
    shadow.className = 'avatar-shadow';
    const motion = document.createElement('span');
    motion.className = 'avatar-motion';
    motion.setAttribute('aria-hidden', 'true');
    const pose = document.createElement('span');
    pose.className = 'avatar-pose';
    const legs = document.createElement('span');
    legs.className = 'avatar-legs';
    legs.append(document.createElement('i'), document.createElement('i'));
    const sprite = document.createElement('img');
    sprite.alt = '';
    sprite.draggable = false;
    const sleepingEyes = document.createElement('span');
    sleepingEyes.className = 'sleeping-eyes';
    sleepingEyes.append(document.createElement('i'), document.createElement('i'));
    const hands = document.createElement('span');
    hands.className = 'typing-hands';
    hands.setAttribute('aria-hidden', 'true');
    hands.append(document.createElement('i'), document.createElement('i'));
    const coffee = document.createElement('span');
    coffee.className = 'coffee-cup';
    const speech = document.createElement('span');
    speech.className = 'speech-bubble';
    speech.textContent = 'â€¢â€¢â€¢';
    const sleep = document.createElement('span');
    sleep.className = 'sleep-sign';
    sleep.textContent = 'z z Z';
    const expression = document.createElement('span');
    expression.className = 'expression-sign';
    pose.append(legs, sprite, sleepingEyes, hands, coffee, speech, sleep, expression);
    motion.append(pose);
    entrance.append(shadow, motion);

    const activity = document.createElement('span');
    activity.className = 'avatar-activity';
    avatar.append(label, entrance, activity);
    node.append(desk, glow, avatar);
    elements.workstations.append(node);
    return { node, avatar, dot, name, kind, sprite, pose, activity, expression, character: 'fox', elapsed: 0, status: null, linked: false };
  }

  function cycleOffset(id) {
    let hash = 0;
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return hash % 16000;
  }

  function renderSprite(station) {
    const pose = spritePose(manifests[station.character], station.status, station.linked, station.elapsed, reducedMotion.matches);
    const source = `${frameBases[station.character]}/${pose.frame}.webp`;
    if (station.sprite.getAttribute('src') !== source) station.sprite.src = source;
    const scene = pose.seated ? 'seated' : 'standing';
    if (station.node.dataset.scene !== scene) station.node.dataset.scene = scene;
    if (station.node.dataset.pose !== pose.animation) station.node.dataset.pose = pose.animation;
    station.pose.style.transform = pose.x ? `translateX(${pose.x}px)` : '';
  }

  function renderAgents() {
    const agents = state.snapshot ? state.snapshot.agents : [];
    assignArt(agents);
    const focused = document.activeElement;
    const focusedRow = focused && focused.classList.contains('agent-row') ? focused.dataset.agentId : null;
    const focusedTeam = focused && focused.classList.contains('team-link') ? focused.dataset.agentId : null;
    const listScroll = elements.agentList.scrollTop;
    const byAgentId = new Map(agents.map((agent) => [agent.id, agent]));
    const layout = layoutOffice(agents, state.order);
    state.order = layout.slots.map((slot) => slot.id);
    updateOfficeLayout(layout);
    const slots = new Map(layout.slots.map((slot) => [slot.id, slot]));
    const childLinks = new Map(layout.links.map((link) => [link.childId, link]));
    const parentIds = new Set(layout.links.map((link) => link.parentId));

    for (const [id, station] of state.stations) {
      if (!byAgentId.has(id)) {
        station.node.remove();
        state.stations.delete(id);
      }
    }

    elements.links.replaceChildren();
    elements.mapMarkers.replaceChildren();
    for (const link of layout.links) {
      const parent = slots.get(link.parentId);
      const child = slots.get(link.childId);
      const x1 = parent.x + 83;
      const y1 = parent.y + 105;
      const x2 = child.x + 83;
      const y2 = child.y + 105;
      const middle = (x1 + x2) / 2;
      const path = document.createElementNS(svgNamespace, 'path');
      path.setAttribute('d', `M ${x1} ${y1} C ${middle} ${y1 - 50}, ${middle} ${y2 - 50}, ${x2} ${y2}`);
      path.setAttribute('class', `office-link${state.selectedId === link.parentId || state.selectedId === link.childId ? ' selected' : ''}`);
      elements.links.append(path);
    }

    for (const slot of layout.slots) {
      const agent = byAgentId.get(slot.id);
      const status = statusOf(agent);
      let station = state.stations.get(slot.id);
      if (!station) {
        station = createStation(slot.id);
        state.stations.set(slot.id, station);
      }
      const link = childLinks.get(slot.id);
      const artIndex = state.artById.get(slot.id);
      const linked = Boolean(link || parentIds.has(slot.id));
      if (station.status !== status || station.linked !== linked) station.elapsed = status === 'running' ? cycleOffset(slot.id) : 0;
      station.status = status;
      station.linked = linked;
      station.character = characters[artIndex];
      const className = `workstation sprite-character ${status}${agent.kind === 'subagent' ? ' subagent' : ''}${link ? ' linked-child' : ''}${parentIds.has(slot.id) ? ' linked-parent' : ''}`;
      if (station.node.className !== className) station.node.className = className;
      station.node.style.left = `${slot.x}px`;
      station.node.style.top = `${slot.y}px`;
      station.node.style.zIndex = String(Math.round(slot.y));
      station.avatar.classList.toggle('selected', slot.id === state.selectedId);
      station.avatar.setAttribute('aria-label', `${agent.title}, ${agent.kind === 'subagent' ? 'Subagent, ' : ''}${statusLabels[status]}`);
      station.dot.className = `avatar-status ${status}`;
      station.name.textContent = agent.title;
      station.kind.hidden = agent.kind !== 'subagent';
      station.node.dataset.character = String(artIndex);
      station.node.style.setProperty('--cycle-offset', `${artIndex * -4.5}s`);
      station.expression.textContent = status === 'error' ? '!' : '?';
      renderSprite(station);
      station.activity.hidden = !agent.activity;
      station.activity.textContent = agent.activity || '';

      const marker = document.createElementNS(svgNamespace, 'circle');
      marker.setAttribute('cx', String(slot.x + 83));
      marker.setAttribute('cy', String(slot.y + 120));
      marker.setAttribute('r', String(Math.max(9, Math.min(20, layout.width / 80))));
      marker.setAttribute('class', `map-marker ${status}`);
      elements.mapMarkers.append(marker);
    }

    elements.agentList.replaceChildren();
    for (const slot of layout.slots) {
      const agent = byAgentId.get(slot.id);
      const status = statusOf(agent);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `agent-row${agent.id === state.selectedId ? ' selected' : ''}`;
      row.dataset.agentId = agent.id;
      const dot = document.createElement('i');
      dot.className = `avatar-status ${status}`;
      const content = document.createElement('span');
      content.className = 'agent-row-text';
      const name = document.createElement('span');
      name.className = 'agent-row-name';
      name.textContent = agent.title;
      const meta = document.createElement('span');
      meta.className = 'agent-row-meta';
      meta.textContent = `${agent.kind === 'subagent' ? 'Subagent' : 'Session'} Â· ${statusLabels[status]}`;
      content.append(name, meta);
      row.append(dot, content);
      row.addEventListener('click', () => selectAgent(agent.id, false));
      elements.agentList.append(row);
    }
    elements.agentList.scrollTop = listScroll;

    const selected = byAgentId.get(state.selectedId);
    elements.detailsCount.textContent = String(agents.length);
    elements.detailsEmpty.hidden = agents.length > 0;
    elements.selectedDetails.hidden = !selected;
    if (selected) {
      elements.selectedTitle.textContent = selected.title;
      const parent = selected.parentId && byAgentId.get(selected.parentId);
      const relationship = selected.kind === 'subagent'
        ? `Subagent${parent ? ` of ${parent.title}` : ''}`
        : 'Session';
      const location = selected.project ? ` Â· ${selected.project}` : '';
      elements.selectedKind.textContent = `${relationship} Â· ${statusLabels[statusOf(selected)]}${location} Â· ${selected.provider}`;
      elements.selectedActivity.textContent = selected.activity || 'No activity details were exposed by this agent host.';

      const related = [];
      if (parent) related.push({ agent: parent, label: 'Parent' });
      for (const link of layout.links) {
        if (link.parentId === selected.id) related.push({ agent: byAgentId.get(link.childId), label: 'Subagent' });
      }
      elements.selectedTeam.hidden = related.length === 0;
      elements.teamList.replaceChildren();
      for (const item of related) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'team-link';
        button.dataset.agentId = item.agent.id;
        button.textContent = `${item.label}: ${item.agent.title}`;
        button.addEventListener('click', () => {
          selectAgent(item.agent.id, false);
          const row = [...elements.agentList.children].find((entry) => entry.dataset.agentId === item.agent.id);
          if (row) row.focus({ preventScroll: true });
        });
        elements.teamList.append(button);
      }
    }
    if (focusedRow) {
      const replacement = [...elements.agentList.children].find((entry) => entry.dataset.agentId === focusedRow);
      if (replacement) replacement.focus({ preventScroll: true });
    } else if (focusedTeam) {
      const replacement = [...elements.teamList.children].find((entry) => entry.dataset.agentId === focusedTeam);
      if (replacement) replacement.focus({ preventScroll: true });
    }
  }

  function renderStatus() {
    const snapshot = state.snapshot;
    const warnings = snapshot ? snapshot.warnings : [];
    let label = 'Connecting';
    let variant = 'offline';
    if (state.paused) {
      label = 'Updates paused';
    } else if (state.error) {
      label = 'Unavailable';
    } else if (snapshot && warnings.length) {
      label = 'Partial view';
      variant = 'partial';
    } else if (snapshot && snapshot.hostCount > 0) {
      label = 'Live';
      variant = '';
    } else if (snapshot) {
      label = 'No host found';
    }
    elements.connection.className = `connection ${variant}`;
    elements.connectionLabel.textContent = label;
    const scopeLabel = elements.scope.selectedOptions[0]?.textContent || 'This workspace';
    elements.scopeCaption.textContent = scopeLabel.toUpperCase();
    elements.scope.title = `Workspace: ${scopeLabel}`;
    elements.scope.disabled = state.paused;
    elements.pause.title = state.paused ? 'Resume visual updates' : 'Pause visual updates (does not pause agents)';
    elements.pause.setAttribute('aria-label', elements.pause.title);
    elements.pause.innerHTML = state.paused
      ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5 15 10l-8 5.5Z"/></svg>'
      : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M13 4v12"/></svg>';
    elements.refresh.disabled = state.paused;
    elements.world.classList.toggle('is-paused', state.paused);

    const warning = state.error || state.spriteError || warnings.join(' ');
    elements.notice.hidden = !warning;
    elements.notice.textContent = warning;
    const noAgents = snapshot && snapshot.agents.length === 0;
    elements.empty.hidden = !noAgents && !state.error;
    if (state.error || (noAgents && warnings.length)) {
      elements.emptyTitle.textContent = 'Agent data unavailable';
      elements.emptyDescription.textContent = 'Agent Studio could not read all local agent data. Open the Agents window or try refreshing.';
    } else if (noAgents && snapshot.hostCount === 0) {
      elements.emptyTitle.textContent = 'No local Agent Host found';
      elements.emptyDescription.textContent = 'Open the VS Code Agents window, then refresh to see its existing sessions.';
    } else {
      elements.emptyTitle.textContent = 'No existing sessions in this scope';
      elements.emptyDescription.textContent = 'Agent Studio watches the agents already running in VS Code. Open Agents or switch workspaces to see available sessions.';
    }
    const refreshed = snapshot && snapshot.refreshedAt ? new Date(snapshot.refreshedAt) : null;
    const updated = refreshed && Number.isFinite(refreshed.getTime())
      ? `Updated ${refreshed.toLocaleTimeString()}`
      : 'Existing local sessions';
    elements.detailsSubtitle.textContent = state.paused ? `Updates paused Â· ${updated}` : updated;
    elements.connection.title = updated;
  }

  function fitScale(layout = state.layout) {
    return Math.max(.01, Math.min(
      elements.viewport.clientWidth / (layout.width + 80),
      elements.viewport.clientHeight / (layout.height + 80),
      1.25
    ));
  }

  function transformFor(layout = state.layout) {
    const scale = fitScale(layout) * state.zoom;
    return {
      scale,
      x: (elements.viewport.clientWidth - layout.width * scale) / 2 + state.panX,
      y: (elements.viewport.clientHeight - layout.height * scale) / 2 + state.panY
    };
  }

  function updateOfficeLayout(layout) {
    const previous = state.layout;
    const oldTransform = transformFor(previous);
    const centerX = (elements.viewport.clientWidth / 2 - oldTransform.x) / oldTransform.scale / previous.width;
    const centerY = (elements.viewport.clientHeight / 2 - oldTransform.y) / oldTransform.scale / previous.height;
    state.layout = layout;
    elements.world.style.width = `${layout.width}px`;
    elements.world.style.height = `${layout.height}px`;
    const viewBox = `0 0 ${layout.width} ${layout.height}`;
    elements.floor.setAttribute('viewBox', viewBox);
    elements.links.setAttribute('viewBox', viewBox);
    elements.map.setAttribute('viewBox', viewBox);
    const skew = (layout.rows - 1) * 55;
    const topLeft = 45 + skew;
    const topRight = layout.width - 45;
    const bottomRight = topRight - skew;
    const bottom = layout.height - 60;
    const floor = `M ${topLeft + 18} 60 L ${topRight - 18} 60 Q ${topRight} 60 ${topRight - 4} 78 L ${bottomRight + 4} ${bottom - 18} Q ${bottomRight} ${bottom} ${bottomRight - 18} ${bottom} L 63 ${bottom} Q 45 ${bottom} 49 ${bottom - 18} L ${topLeft - 4} 78 Q ${topLeft} 60 ${topLeft + 18} 60 Z`;
    const edge = `M 49 ${bottom - 18} Q 45 ${bottom} 63 ${bottom} L ${bottomRight - 18} ${bottom} Q ${bottomRight} ${bottom} ${bottomRight + 4} ${bottom - 18} L ${bottomRight + 4} ${bottom - 2} Q ${bottomRight} ${bottom + 16} ${bottomRight - 18} ${bottom + 16} L 63 ${bottom + 16} Q 45 ${bottom + 16} 49 ${bottom - 2} Z`;
    for (const item of [elements.floorShadow, elements.floorSurface, elements.floorTiles, elements.mapIsland]) item.setAttribute('d', floor);
    elements.floorEdge.setAttribute('d', edge);
    elements.board.setAttribute('transform', `translate(${layout.width - 118} 67)`);
    elements.plant.setAttribute('transform', `translate(43 ${layout.height - 152})`);

    if ((previous.width !== layout.width || previous.height !== layout.height) &&
        (state.zoom !== 1 || state.panX !== 0 || state.panY !== 0)) {
      const scale = fitScale(layout) * state.zoom;
      state.panX = elements.viewport.clientWidth / 2 - centerX * layout.width * scale -
        (elements.viewport.clientWidth - layout.width * scale) / 2;
      state.panY = elements.viewport.clientHeight / 2 - centerY * layout.height * scale -
        (elements.viewport.clientHeight - layout.height * scale) / 2;
    }
    updateTransform();
  }

  function updateTransform() {
    const { width, height } = state.layout;
    const { scale, x, y } = transformFor();
    elements.world.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    elements.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
    const left = Math.max(0, Math.min(width, -x / scale));
    const top = Math.max(0, Math.min(height, -y / scale));
    const right = Math.max(left, Math.min(width, (elements.viewport.clientWidth - x) / scale));
    const bottom = Math.max(top, Math.min(height, (elements.viewport.clientHeight - y) / scale));
    elements.mapView.setAttribute('x', String(left));
    elements.mapView.setAttribute('y', String(top));
    elements.mapView.setAttribute('width', String(right - left));
    elements.mapView.setAttribute('height', String(bottom - top));
  }

  function setZoom(zoom, x = elements.viewport.clientWidth / 2, y = elements.viewport.clientHeight / 2) {
    const next = Math.max(.6, Math.min(Math.max(2, 1.25 / fitScale()), zoom));
    const old = transformFor();
    const worldX = (x - old.x) / old.scale;
    const worldY = (y - old.y) / old.scale;
    state.zoom = next;
    const nextScale = fitScale() * next;
    state.panX = x - worldX * nextScale - (elements.viewport.clientWidth - state.layout.width * nextScale) / 2;
    state.panY = y - worldY * nextScale - (elements.viewport.clientHeight - state.layout.height * nextScale) / 2;
    updateTransform();
  }

  function revealAgent(id) {
    const slot = state.layout.slots.find((item) => item.id === id);
    if (!slot) return;
    const transform = transformFor();
    const x = transform.x + (slot.x + 83) * transform.scale;
    const y = transform.y + (slot.y + 105) * transform.scale;
    if (x >= 40 && x <= elements.viewport.clientWidth - 40 && y >= 40 && y <= elements.viewport.clientHeight - 40) return;
    state.panX = (state.layout.width / 2 - slot.x - 83) * transform.scale;
    state.panY = (state.layout.height / 2 - slot.y - 105) * transform.scale;
    updateTransform();
  }

  elements.detailsToggle.addEventListener('click', () => setDetailsOpen(elements.detailsPanel.hidden));
  byId('details-close').addEventListener('click', () => setDetailsOpen(false));
  byId('open-agents').addEventListener('click', () => vscode.postMessage({ type: 'openAgents' }));
  byId('empty-open').addEventListener('click', () => vscode.postMessage({ type: 'openAgents' }));
  elements.refresh.addEventListener('click', () => vscode.postMessage({ type: 'refresh' }));
  elements.pause.addEventListener('click', () => vscode.postMessage({ type: 'pause', paused: !state.paused }));
  elements.scope.addEventListener('change', () => vscode.postMessage({ type: 'scope', scope: elements.scope.value }));
  elements.openSession.addEventListener('click', () => {
    const selected = state.snapshot && state.snapshot.agents.find((agent) => agent.id === state.selectedId);
    if (selected) vscode.postMessage({ type: 'openSession', sessionResource: selected.sessionResource });
  });
  byId('zoom-in').addEventListener('click', () => setZoom(state.zoom * 1.2));
  byId('zoom-out').addEventListener('click', () => setZoom(state.zoom / 1.2));
  byId('zoom-fit').addEventListener('click', () => {
    state.zoom = 1; state.panX = 0; state.panY = 0; updateTransform();
  });
  elements.viewport.addEventListener('wheel', (event) => {
    if (event.target.closest('.details-panel')) return;
    event.preventDefault();
    const bounds = elements.viewport.getBoundingClientRect();
    setZoom(state.zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1), event.clientX - bounds.left, event.clientY - bounds.top);
  }, { passive: false });
  elements.viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.target.closest('button, .details-panel, .map-card, .legend, .notice, .empty-card')) return;
    state.dragging = { x: event.clientX, y: event.clientY, panX: state.panX, panY: state.panY };
    elements.viewport.setPointerCapture(event.pointerId);
    elements.viewport.classList.add('dragging');
  });
  elements.viewport.addEventListener('pointermove', (event) => {
    if (!state.dragging) return;
    state.panX = state.dragging.panX + event.clientX - state.dragging.x;
    state.panY = state.dragging.panY + event.clientY - state.dragging.y;
    updateTransform();
  });
  function stopDragging() {
    state.dragging = null;
    elements.viewport.classList.remove('dragging');
  }
  elements.viewport.addEventListener('pointerup', stopDragging);
  elements.viewport.addEventListener('pointercancel', stopDragging);
  elements.map.addEventListener('click', (event) => {
    const bounds = elements.map.getBoundingClientRect();
    const mapScale = Math.min(bounds.width / state.layout.width, bounds.height / state.layout.height);
    const left = bounds.left + (bounds.width - state.layout.width * mapScale) / 2;
    const top = bounds.top + (bounds.height - state.layout.height * mapScale) / 2;
    const worldX = (event.clientX - left) / mapScale;
    const worldY = (event.clientY - top) / mapScale;
    if (worldX < 0 || worldX > state.layout.width || worldY < 0 || worldY > state.layout.height) return;
    const scale = fitScale() * state.zoom;
    state.panX = (state.layout.width / 2 - worldX) * scale;
    state.panY = (state.layout.height / 2 - worldY) * scale;
    updateTransform();
  });
  window.addEventListener('resize', updateTransform);
  let lastFrameTime = performance.now();
  function animateSprites(now) {
    const delta = Math.max(0, now - lastFrameTime);
    lastFrameTime = now;
    if (!state.paused && !document.hidden && !reducedMotion.matches) {
      for (const station of state.stations.values()) {
        station.elapsed += delta;
        renderSprite(station);
      }
    }
    requestAnimationFrame(animateSprites);
  }
  reducedMotion.addEventListener('change', () => {
    lastFrameTime = performance.now();
    for (const station of state.stations.values()) renderSprite(station);
  });
  document.addEventListener('visibilitychange', () => {
    lastFrameTime = performance.now();
    elements.world.classList.toggle('is-hidden', document.hidden);
  });
  window.addEventListener('message', (event) => {
    const message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.type === 'snapshot') {
      const previousAgents = state.snapshot && JSON.stringify(state.snapshot.agents);
      state.snapshot = message.snapshot;
      state.error = '';
      if (!state.snapshot.agents.some((agent) => agent.id === state.selectedId)) {
        state.selectedId = state.snapshot.agents.length ? state.snapshot.agents[0].id : null;
      }
      if (previousAgents !== JSON.stringify(state.snapshot.agents)) renderAgents();
      renderStatus();
    } else if (message.type === 'error') {
      state.error = message.message;
      state.snapshot = null;
      state.selectedId = null;
      renderAgents();
      renderStatus();
    } else if (message.type === 'scope') {
      if (state.scope !== message.selected) {
        state.snapshot = null;
        state.selectedId = null;
        state.error = '';
        renderAgents();
      }
      state.scope = message.selected;
      const options = JSON.stringify(message.options);
      if (state.scopeOptions !== options) {
        elements.scope.replaceChildren(...message.options.map(item => {
          const option = document.createElement('option');
          option.value = item.id;
          option.textContent = item.label;
          option.disabled = Boolean(item.disabled);
          return option;
        }));
        state.scopeOptions = options;
      }
      elements.scope.value = state.scope;
      renderStatus();
    } else if (message.type === 'paused') {
      state.paused = message.paused;
      renderStatus();
    }
  });
  for (const character of characters) {
    for (const frame of Object.keys(manifests[character].frames)) {
      const image = new Image();
      image.addEventListener('error', () => {
        state.spriteError = 'Character animation frames could not be loaded. Reinstall Agent Studio.';
        renderStatus();
      }, { once: true });
      image.src = `${frameBases[character]}/${frame}.webp`;
    }
  }
  updateOfficeLayout(state.layout);
  requestAnimationFrame(animateSprites);
  vscode.postMessage({ type: 'ready' });
})();
