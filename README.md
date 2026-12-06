# This Is Water: a living fishtank

Advent of AI Slop, day 1. A fishtank that shows only fish, until you ask "what the hell is water?" Then the water,
the current, the light and the glass appear, and the sound opens up. After David Foster Wallace's 2005 Kenyon
commencement speech, *This Is Water*.

Controls: button or space bar toggles awareness. "sound" turns on audio (browsers need a click first).

## Sources

- Speech: David Foster Wallace, [*This Is Water*](https://en.wikipedia.org/wiki/This_Is_Water) (2005). A few short
  phrases are quoted or paraphrased in captions.
- No external images or audio. Graphics are canvas, sound is synthesized with WebAudio (brown noise + bubble blips).

## How it was made

Claude Code with Claude Sonnet 5.5 (`claude-sonnet-5-5`), one session. Tokens used: not measured.

```sh
pnpm install
pnpm dev
pnpm build
```
