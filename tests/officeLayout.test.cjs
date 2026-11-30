const assert = require('node:assert/strict');
const { test } = require('node:test');
const { layoutOffice } = require('../media/officeLayout');

const agents = (count) => Array.from({ length: count }, (_, index) => ({ id: `agent-${index}` }));
// Include labels and activity badges that extend beyond the workstation.
const visualBounds = (slot) => ({
  left: slot.x - 7, right: slot.x + 230,
  top: slot.y - 11, bottom: slot.y + 222
});

test('the office grows to give every agent its own non-overlapping workstation', () => {
  let previousArea = 0;
  for (const count of [0, 1, 2, 4, 9, 40, 120]) {
    const layout = layoutOffice(agents(count));
    assert.equal(layout.slots.length, count);
    assert.ok(layout.width * layout.height >= previousArea);
    if (count > 1) assert.ok(layout.width * layout.height > previousArea);
    previousArea = layout.width * layout.height;
    for (const [index, slot] of layout.slots.entries()) {
      const bounds = visualBounds(slot);
      assert.ok(bounds.left >= 0 && bounds.right <= layout.width);
      assert.ok(bounds.top >= 0 && bounds.bottom <= layout.height);
      for (const other of layout.slots.slice(index + 1)) {
        const otherBounds = visualBounds(other);
        assert.ok(bounds.right <= otherBounds.left || otherBounds.right <= bounds.left ||
          bounds.bottom <= otherBounds.top || otherBounds.bottom <= bounds.top);
      }
    }
  }
});

test('preserves order on refresh, groups real subagents, and omits missing relationships', () => {
  const first = [
    { id: 'one' }, { id: 'other' },
    { id: 'child', parentId: 'one' }, { id: 'grandchild', parentId: 'child' },
    { id: 'orphan', parentId: 'missing' }
  ];
  const initial = layoutOffice(first);
  assert.deepEqual(initial.slots.map((slot) => slot.id), ['one', 'child', 'grandchild', 'other', 'orphan']);
  assert.deepEqual(initial.links, [
    { parentId: 'one', childId: 'child' },
    { parentId: 'child', childId: 'grandchild' }
  ]);
  const reordered = layoutOffice([...first].reverse(), initial.slots.map((slot) => slot.id));
  assert.deepEqual(reordered.slots, initial.slots);

  const reduced = layoutOffice(first.filter((agent) => agent.id !== 'child'), initial.slots.map((slot) => slot.id));
  assert.deepEqual(reduced.slots.map((slot) => slot.id), ['one', 'grandchild', 'other', 'orphan']);
  assert.deepEqual(reduced.links, []);
});
