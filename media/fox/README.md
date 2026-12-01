# Fox Agent Sprite Pack

24-frame PNG/WebP pack for Agent Studio.

- `fox-agent-atlas.png` / `.webp`: 6x4 atlas.
- `png/`: individual lossless PNG frames.
- `webp/`: individual lossless WebP frames.
- `manifest.json`: frame coordinates and suggested animation sequences/FPS.

Suggested states: idle, walk, talk, work, drink, sleep, celebrate, rest, think.

Agent Studio plays the individual WebP files using `manifest.json`; PNG frames and the atlases remain source/export alternatives. The runtime honors animation FPS and one-shot playback, pauses on the studio pause button and when hidden, and uses a static frame for reduced motion. Working, walking, talking and coffee actions are illustrative; only the session status and reported relationships come from the host.

The supplied generated frames contain visible edge/background remnants in places. Integration leaves the originals untouched; clean the source pack for a cleaner production appearance.
