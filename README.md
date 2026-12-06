# This Is Water: a living fishtank

Advent of AI Slop, day 1. A fishtank that shows only fish, until you ask "what the hell is water?" Then the water,
the current, the light and the glass appear, and the sound opens up. After David Foster Wallace's 2005 Kenyon
commencement speech, *This Is Water*.

Controls: button or space bar toggles awareness. "sound" turns on audio (browsers need a click first).

Click the tank to drop food: junk when busy, salad when aware. Click a fish to hear it talk, or change its outfit. Seven fish have a disguise when busy and are their true self when aware (Clark Kent / Superman, dogfish / dog, catfish / cat, lionfish / lion, angelfish / angel, clownfish / clown, plastic bag / balloon fish). Click the seahorse for a boop, and the treasure chest to make it burp bubbles.

## Ideas for later


## Sources

- Speech: David Foster Wallace, [*This Is Water*](https://en.wikipedia.org/wiki/This_Is_Water) (2005). A few short
  phrases are quoted or paraphrased in captions.
- Seahorse lines in busy mode: short lines from the film *Dumb and Dumber* (1994), as transcribed on [Quote Ambition](https://quoteambition.com/dumb-and-dumber-quotes/) (not checked against the film), plus a few of my own. The aware-mode lines are original.
- No external images or audio. Graphics are canvas, sound is synthesized with WebAudio (brown noise, bubble blips, the tune, the PA chime and static); announcements use the browser's built-in speech voice.

## How it was made

Claude Code with Claude Sonnet 5.5 (`claude-sonnet-5-5`), one session. Tokens used: not measured.

```sh
pnpm install
pnpm dev
pnpm build
```
