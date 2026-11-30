((root) => {
  function layoutOffice(agents, previousOrder = []) {
    const byId = new Map(agents.map((agent) => [agent.id, agent]));
    const stableOrder = [];
    const seen = new Set();
    for (const id of [...previousOrder, ...byId.keys()]) {
      if (byId.has(id) && !seen.has(id)) {
        seen.add(id);
        stableOrder.push(id);
      }
    }

    const children = new Map();
    const roots = [];
    for (const id of stableOrder) {
      const parent = byId.get(id).parentId;
      if (parent && parent !== id && byId.has(parent)) {
        if (!children.has(parent)) children.set(parent, []);
        children.get(parent).push(id);
      } else {
        roots.push(id);
      }
    }

    const order = [];
    const visited = new Set();
    function visit(id) {
      if (visited.has(id)) return;
      visited.add(id);
      order.push(id);
      for (const child of children.get(id) || []) visit(child);
    }
    for (const id of roots) visit(id);
    for (const id of stableOrder) visit(id);

    const columns = Math.min(Math.max(1, order.length), Math.ceil(Math.sqrt(Math.max(1, order.length) * 1.4)));
    const rows = Math.max(1, Math.ceil(order.length / columns));
    const rowSpacing = 245;
    const width = 280 + columns * 245 + (rows - 1) * 55;
    const height = 415 + (rows - 1) * rowSpacing;
    const slots = order.map((id, index) => {
      const row = Math.floor(index / columns);
      const column = index % columns;
      const rowSize = Math.min(columns, order.length - row * columns);
      return {
        id,
        x: 130 + (rows - 1 - row) * 55 + column * 245 + (columns - rowSize) * 122.5,
        y: 94 + row * rowSpacing
      };
    });
    const links = [];
    for (const id of order) {
      const parentId = byId.get(id).parentId;
      if (parentId && parentId !== id && byId.has(parentId)) {
        links.push({ parentId, childId: id });
      }
    }
    return { width, height, rows, columns, slots, links };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { layoutOffice };
  } else {
    root.AgentStudioLayout = { layoutOffice };
  }
})(globalThis);
