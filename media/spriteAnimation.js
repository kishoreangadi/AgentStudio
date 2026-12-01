((root) => {
  function spritePose(manifest, status, linked, elapsed, reducedMotion = false) {
    let animation = 'idle';
    let time = elapsed;
    let x = 0;
    if (status === 'running') {
      animation = 'work';
      if (!reducedMotion) {
        time = elapsed % 16000;
        if (time >= 7000 && time < 9000) {
          animation = 'drink';
          time -= 7000;
        } else if (time >= 9000 && time < 10500) {
          animation = 'walk';
          time -= 9000;
          x = -28 * time / 1500;
        } else if (time >= 10500 && time < 13000) {
          animation = linked ? 'talk' : 'idle';
          time -= 10500;
          x = -28;
        } else if (time >= 13000 && time < 14500) {
          animation = 'walk';
          time -= 13000;
          x = -28 * (1 - time / 1500);
        }
      }
    } else if (status === 'idle') {
      animation = 'sleep';
    } else if (status === 'input') {
      animation = 'think';
    } else if (status === 'error') {
      return { animation: 'surprised', frame: 'express_surprised', seated: false, x: 0 };
    }
    const sequence = manifest.animations[animation];
    const index = reducedMotion ? 0 : Math.floor(time * sequence.fps / 1000);
    const frame = sequence.frames[sequence.repeat === -1
      ? index % sequence.frames.length
      : Math.min(index, sequence.frames.length - 1)];
    return { animation, frame, seated: ['work', 'drink', 'sleep'].includes(animation), x };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { spritePose };
  } else {
    root.AgentStudioSprites = { spritePose };
  }
})(globalThis);
