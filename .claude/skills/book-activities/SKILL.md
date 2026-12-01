---
name: book-activities
description: Make the touch-and-record activities and the notebook finale for the book Simon chose on the reading page, written to _data/activities/<slug>.yml. Use when the user says "<제목> 활동 만들어", "책 활동 만들어", "독후 활동 만들어", or the reading page shows that a chosen book's activities are on the way.
---

# book-activities

Simon's reading page (/reading/) replaces the written report with per-book activities, made **after** he chooses a book.
`assets/activities.js` reads `_data/activities/<slug>.yml`; until that file exists the page shows
"활동을 만들고 있어요" and the notebook step stays locked. Sophia's pages (`kid.young`) keep the drawing report and do not use this.

## Steps

1. Find the book: the slug is in `_data/weekly.yml` (this week's pair) or the roadmap (`_data/roadmap.yml`, books reserved on 책 추가).
   The user names the title; match it to the slug.
2. Learn the book's real content before writing anything: its table of contents and publisher description on Aladin
   (in ego lite: the product page, scroll down so `#div_TOC_All` loads), plus what you reliably know of the story.
   Do not invent plot details, character names or quotes. Example sentences written for an activity (not from the book)
   are fine when the activity is about a concept; say so in a comment at the top of the file.
3. Write 4-5 activities that fit this book's shape, from easy to harder, then the finale. Good fits:
   - `web` mind map around a central symbol or word (e.g. 「샬롯의 거미줄」's four web words)
   - `radial` relation map: the main character in the centre, "A → main character" slots, chips that say what each did
   - `flow` time order (seasons, chapters, before/after) or, with `chain: true`, problem → solution → result
   - `sort` with `venn: true` to compare two characters or ideas (left only / both / right only), or plain bins
     (사실/의견, 주관/객관, 넘겨짚기/근거 충분)
4. Each activity needs `id kind title level skill when intro slots chips record`; web and radial also `center`.
   Every chip with `to` must point at a slot id; one or two chips without `to` are traps (things that did not happen).
   web/radial/flow slots take exactly one chip each; sort bins take several. Keep chip text under about 40 characters.
   `record` is the question Simon answers aloud after the board: open, about his own thinking, answerable in a minute or two.
5. `finale`: `intro`, three `situations` (`emoji`, `text`) where he would introduce or quote the book in about one minute
   (telling a younger child, answering a friend's real question, a class meeting topic), and the four-line `frame` for the notebook.
   Ask him to copy one sentence from the book with its page number rather than giving him a quote.
6. Check: `ruby -ryaml -e 'YAML.load_file("_data/activities/<slug>.yml")'`, build, open /reading/ at iPad size and
   place every chip once. Then commit and deploy only when the user asks.

Reference file: `_data/activities/syalrotui-geomijul.yml`.

## Icons

Sticker icons drawn with Google Flow live in `assets/img/activities/<name>.webp`; `_data/activity_icons.yml` lists every name
and what it is for. Give each situation an `icon` (`sit-library`, `sit-friend`, `sit-meeting`, `sit-comfort`, `sit-recommend`,
`sit-family`, `sit-present`, `sit-letter`, `sit-quote`) and keep `emoji` as a fallback. Activities take their icon from
`kind` (`chain: true` uses `chain`); set `icon` only to override. When a book needs an icon that is not there, draw it in the
same Flow project with the same style words (chunky rounded shapes, thick navy #1f2a5c outline, white sticker border,
yellow/coral/teal/purple, white background, no text), cut it to 256 px with a transparent background, and add it to the list.

## What stays on the iPad

Board progress is in localStorage (`readcheck:quest:v1`, `acts` and `finale`), recordings in IndexedDB `book-voice`,
the notebook photo in IndexedDB `simon-books`. Nothing is uploaded.
