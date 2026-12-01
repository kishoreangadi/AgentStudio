const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { spritePose: foxPose } = require('../media/spriteAnimation');
const manifest = require('../media/fox/manifest.json');
const characters = ['fox', 'rabbit', 'panda', 'penguin', 'gorilla'];

test('working characters use real sprite frames, seats only for furniture poses, and returns to work', () => {
  const samples = [
    [0, 'work', true, 0],
    [7000, 'drink', true, 0],
    [9750, 'walk', false, -14],
    [10500, 'talk', false, -28],
    [13750, 'walk', false, -14],
    [14500, 'work', true, 0],
    [16000, 'work', true, 0]
  ];
  for (const [elapsed, animation, seated, x] of samples) {
    const pose = foxPose(manifest, 'running', true, elapsed);
    assert.equal(pose.animation, animation);
    assert.equal(pose.seated, seated);
    assert.equal(pose.x, x);
  }
  assert.equal(foxPose(manifest, 'running', false, 11000).animation, 'idle');
  const frames = new Set();
  for (const status of ['running', 'idle', 'input', 'error', 'unknown']) {
    for (let elapsed = 0; elapsed <= 32000; elapsed += 100) {
      const pose = foxPose(manifest, status, true, elapsed);
      assert.ok(manifest.frames[pose.frame], `Missing manifest frame: ${pose.frame}`);
      frames.add(pose.frame);
    }
    for (const frame of frames) {
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'media', 'fox', 'webp', `${frame}.webp`)));
    }
  }
});

test('sprite playback follows manifest FPS and one-shot drinking holds its last frame', () => {
  assert.equal(foxPose(manifest, 'running', true, 0).frame, 'work_01');
  assert.equal(foxPose(manifest, 'running', true, 167).frame, 'work_02');
  assert.equal(foxPose(manifest, 'running', true, 334).frame, 'work_01');
  assert.equal(foxPose(manifest, 'running', true, 7000).frame, 'drink_01');
  assert.equal(foxPose(manifest, 'running', true, 7334).frame, 'drink_02');
  assert.equal(foxPose(manifest, 'running', true, 8999).frame, 'drink_02');
});

test('host status changes and reduced motion choose a static representative pose', () => {
  assert.equal(foxPose(manifest, 'idle', true, 0).frame, 'sleep_01');
  assert.equal(foxPose(manifest, 'idle', true, 500).frame, 'sleep_02');
  assert.equal(foxPose(manifest, 'input', true, 9000).frame, 'think_01');
  assert.equal(foxPose(manifest, 'error', true, 9000).frame, 'express_surprised');
  assert.equal(foxPose(manifest, 'unknown', true, 0).frame, 'idle_01');
  for (const status of ['running', 'idle', 'input', 'error', 'unknown']) {
    assert.deepEqual(foxPose(manifest, status, true, 0, true), foxPose(manifest, status, true, 11000, true));
  }
});
