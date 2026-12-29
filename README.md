# Học tiếng Việt

A free course for northern Vietnamese, taught in English. It runs in the browser on phone and desktop, needs no account and works offline. Progress stays on the device.

## Run it

```bash
npm install
npm run dev
```

`npm test` checks the content and the learning rules, `npm run build` creates the site in `dist/`.

The site is only files, any web server with HTTPS will do (without it, browsers allow neither offline use nor the microphone). The `Dockerfile` builds it and serves it with nginx on port 80, compressed and with the right caching:

```bash
docker build -t hoc-tieng-viet . && docker run --rm -p 8080:80 hoc-tieng-viet
```

## How learning works

A chapter is a path: lessons, a text, a conversation, a test. The first one starts with the six tones. Exactly one step is open at a time, and pressing the big button leads through the whole course.

- **A lesson** starts with its words. Once all of them are known, its grammar opens and runs in short parts, one after the other.
- **A word is known** after two recalls in a row without help. It then comes back for a check on later days (FSRS).
- **A lesson has up to seven kinds of exercise:** understand it, fill the gap, turn it around, find the mistake, find the answer, catch the number, write what you hear, build the sentence.
- **Every usual way to say it is right.** Each sentence lists its other wordings, and `src/lib/variants.ts` knows which words can be left out or moved, for example **có** in "Dì (có) khỏe không ạ?". Only when listening does the exact sentence count.
- **Accents can be typed without a Vietnamese keyboard.** On a computer, plain keys turn into Vietnamese letters (Telex: `aa` is â, `as` is á, `dd` is đ). On phones this is off, they have their own keyboard. Plain letters are always enough, then the accent is asked.
- **Only what lies ahead is locked.** Finished things can be repeated any time, under "Practise" and "Look up".
- **Mistakes that repeat** become a line in "Corrections" with their own practice. Three good days clear a line.
- **Each chapter has a test** with sentences nobody has seen before. 6 of 7 is a pass. Passing it first skips the chapter.

The path is in `src/lib/path.ts`, all values are in `RULES` in `src/lib/progress.ts` and `SPOT_RULES` in `src/lib/spots.ts`.

## Where things are

- `src/content/`: chapters, family data and the list of recordings. Change sentences here.
- `src/lib/`: tones and spelling, answer checking, progress, practice sessions. No interface code.
- `src/ui/`: the pages. `kit.tsx` holds the building blocks of the exercise book, `run/` everything that is practised.
- `design/`: the binding design rules, all screens as boards, and the kit that draws and measures them. Read `design/DESIGN.md` before touching the interface.
- `tests/content.test.ts` fails if a sentence uses a word that has not been taught yet, or if a final check sentence appears earlier.

## Write a chapter

The words of every lesson are planned in `src/content/syllabus.ts`. A chapter is one file, `chapter3.ts` is a good model. Sentences are written with the helpers in `make.ts`: gaps and mistakes name the word, `[x]` in another wording may be left out, `{a|b}` is a choice.

```bash
npx tsx scripts/check-chapter.ts 3
npx tsx scripts/check-chapter.ts 3 print
npx tsx scripts/check-chapter.ts 3 accepted
npx tsx scripts/try.ts 3 "Nhà em có hai con chó." "Em có hai con chó."
```

The first lists everything that is wrong, the second prints the chapter to read, the third every answer that counts as right, and the last says how an answer would be judged.

## Recordings

All audio is computer-generated with [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) (Apache 2.0), voices Hải Đăng and Ngọc Huyền. After changing sentences:

```bash
mkdir -p .audio-work && npx tsx scripts/audio-list.ts > .audio-work/list.json
<VieNeu venv>/bin/python scripts/make_audio.py
<VieNeu venv>/bin/python scripts/make_audio.py --collect
<VieNeu venv>/bin/python scripts/make_audio.py --redo
```

Only missing recordings are made. To redo one, delete its file first.

## Status

The course covers A1: 17 chapters, 51 lessons, about 550 words. Every chapter was checked by a second reader, but not yet by a native speaker. Open questions are in `design/fragen.md`. In the app, Settings → "Check all sentences" lists everything with sound and lets you mark mistakes.

## License

MIT, see `LICENSE`. Typefaces, one icon, the voices and the libraries come from others and keep their own licenses, listed in `public/licenses.txt`.
