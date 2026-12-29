# Học tiếng Việt

A free course for northern Vietnamese, taught in English. It runs in the browser on phone and desktop, needs no account and works offline. Progress stays on the device.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the content and the learning rules, `npm run build` creates the site in `dist/`.

## How a chapter works

Three rounds of new words and one grammar pattern each, then tone training, a text and a final check with sentences nobody has seen before.

| Step | Opens when |
|---|---|
| Grammar | 80 % of the round's words were recalled twice in a row |
| Next round | 8 of 10 right in the grammar practice |
| Text | 95 % of its words are learned and all patterns work |
| Next chapter | 6 of 7 in the final check, and 80 % of the words still hold on another day |

The final check is always open. Passing it first skips the chapter. All values are in `RULES` in `src/lib/progress.ts`.

## Where things are

- `src/content/`: chapters, family data and the list of recordings. Change sentences here.
- `src/lib/`: tones and spelling, answer checking, progress, practice sessions. No interface code.
- `src/ui/`: the screens.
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

The Vietnamese has not been fully checked by a native speaker yet. In the app, Settings → "Check all sentences as a native speaker" lists everything with sound and lets you mark mistakes.
