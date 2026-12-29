# Học tiếng Việt

A free course for northern Vietnamese, taught in English. It runs in the browser on phone and desktop, needs no account and works offline. Progress stays on the device.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the content and the learning rules, `npm run build` creates the site in `dist/`.

## How learning works

Words, grammar, tones and texts are always open, in any order and as often as you like. The start page suggests one thing and says why.

- **A word is known** after two recalls in a row without help. It then comes back for a check on later days (FSRS).
- **A topic works** when 8 of 10 mixed sentences are right the first time.
- **Mistakes that repeat** become a line in "Corrections" with their own practice. Three good days clear a line.
- **The only limit:** new word pages pause while 15 known words have never been used in a right sentence.
- **Each chapter has a test** with sentences nobody has seen before. 6 of 7 is a pass, and its topics count as working.

All values are in `RULES` in `src/lib/progress.ts` and `SPOT_RULES` in `src/lib/spots.ts`.

## Where things are

- `src/content/`: chapters, family data and the list of recordings. Change sentences here.
- `src/lib/`: tones and spelling, answer checking, progress, practice sessions. No interface code.
- `src/ui/`: the pages. `kit.tsx` holds the building blocks of the exercise book, `run/` everything that is practised.
- `design/`: the binding design rules, all screens as boards, and the kit that draws and measures them. Read `design/DESIGN.md` before touching the interface.
- `tests/content.test.ts` fails if a sentence uses a word that has not been taught yet, or if a final check sentence appears earlier.

## Recordings

All audio is computer-generated with [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) (Apache 2.0), voices Hải Đăng and Ngọc Huyền. After changing sentences:

```bash
mkdir -p .audio-work && npx tsx scripts/audio-list.ts > .audio-work/list.json
<VieNeu venv>/bin/python scripts/make_audio.py
<VieNeu venv>/bin/python scripts/make_audio.py --collect
```

Only missing recordings are made. To redo one, delete its file first.

## Status

The Vietnamese has not been fully checked by a native speaker yet. In the app, Settings → "Check all sentences" lists everything with sound and lets you mark mistakes.
