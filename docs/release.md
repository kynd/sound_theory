# Releasing pages to kynd.info/writing

Pages are written here and published from the writing repo (`~/Documents/Writing`, `kynd/writing`),
a few at a time. This repo stays the source: a released page is changed here and ported again,
never edited in the writing repo.

The dashboard is the Release Plan page (`/release-plan`, on the dev server only): every page
with its status and ideas for a post, in release order or by category, and the links waiting for a page.

## Review

Every page starts as "Needs review". When the user says they have reviewed one, and only then, record it:
`npm run release -- reviewed scales`, with as many slugs as they named. A page edited after that shows as "Edited since
review" and has to be reviewed again. A page that is not reviewed is not ported.

## Top pages

The series' top page and each category's top page (Sound and Timbre) go out with the first page
that needs them, so they have no number in the order. They have a review status too, and ideas for a post
(`release/sections.json`). An unreviewed one is a note in the check, not an error: ask the user about it before publishing.

## Releasing a page

1. **The user names the page** ("release Scales"). Look at its status on the dashboard.
2. **Check it:** `npm run release -- check scales`. An error stops the release; a note is to be read:
   - errors: not reviewed, still in Working Draft, `[ALT]` demos not chosen yet, a missing demo, a link to a page
     or heading that does not exist, a dead link to another site, a slug the writing repo already has,
     a post too long for X
   - notes: links that will be held, words such as "on the next page" that count on the order, and
     sites that would not answer the check (open those by hand)
3. **Port it:** `npm run release -- port scales`, with as many slugs as go out together.
   `--without-alts` leaves the `[ALT]` demos out and keeps the first one. This writes the page, its section's
   index, the series index, the demos and library files it uses, `DocLayout.astro`, and `astro.config.mjs`.
4. **Check the result:** `npm run release -- verify` rebuilds the search index and the site there, and checks that
   links lead somewhere and demos have all their files. Then look at the page and play its demos
   (`npm run preview` in the writing repo).
5. **Publish, only when the user says so:** commit in the writing repo, adding by name only the files the
   tool wrote (that repo has untracked files of its own), and push `main`. The site deploys itself in a few minutes.
6. **Record it:** `npm run release -- published` marks the ported pages as released, once they answer
   on kynd.info. Commit `release/` here.
7. Ideas for the post are on the dashboard: pick a line in either language, or both, and copy them with the link.

The tool never commits or pushes. `WRITING_DIR=… npm run release -- port …` writes to another copy of the
writing repo, to try something out.

## Links to pages that are not out

On the published page, a link to an unreleased page becomes its words, with a small "coming soon" (近日公開)
beside the first mention in each language. In a category's index, unreleased pages are left out, with a line
that more are coming. The series page is the planned table of contents: it lists every page in the plan, those not out yet as
plain names. The links taken out are recorded in `release/state.json` (`held`) and listed
on the dashboard. Porting a page puts every link to it back, on every page already out: the
tool prints which, and those pages are in the same commit. Nothing is unlinked by hand, and the pages here keep all their links.

## Changing a released page

Each port keeps a copy of the page in `release/published/`, and only that copy is published. So work on a page
here never slips out when another page is ported. A released page edited here shows as "Released, edited since";
port it again to publish the change. The library, styles, and demos have no such copy: they go out as they are here, so check that
the demos of released pages still work before porting.

A page moved to another section here moves there with the next port. Its address stays the same.
A slug must not change once the page is out.

If a file was changed in the writing repo since the last port, the tool stops before writing anything and
names it. Carry the change over here, then port again. When it is `DocLayout.astro` or
`astro.config.mjs`, also put the file's new hash (the first 16 digits of its SHA-256) under `shared` in `state.json`.

## Files

| File | What it holds |
|---|---|
| `release/plan.json` | The pages in release order, with ideas for posts in English and Japanese. Move an entry to change the order. |
| `release/sections.json` | Ideas for posts about the top pages. |
| `release/state.json` | What the user has reviewed, what is ported and released, when, the links held, and a hash of every file written. Written by the tool. |
| `release/published/` | Each ported page as it was published, before links are taken out. Written by the tool. |
| `scripts/release/` | `index.mjs`, the commands, and `lib.mjs`, which the dashboard shares. |
| `src/pages/release-plan.astro` | The dashboard, made from the files above on every load. |

A new page needs an entry in `plan.json`: the longest `en` and `ja` lines together, with the link, are at most 280 as X counts them
(a full-width character is 2, a link 23). The order keeps five different topics in any five pages in a row.
The pages of Advanced Ideas for Improvising and Modern Harmony and Lines come late (from about number 60), in the order
of their categories' lists, each after the pages it builds on, such as Tritone Substitution before Upper Structure Triads.
A page with no entry is not planned for release: the dashboard still lists it, with no number.

`en` and `ja` are lists of ideas for a post, three or so each, to pick from or riff on that day. They are hints, not final text,
written the way one would say it to a friend: "Why does slowing a tape also lower the pitch?", 「音を拍からずらしてみる」. The two languages
are written separately, each natural in its own way, and need not match. Not a summary of the page, nothing pedantic, no catchy phrases or
figures of speech ("the tune starts to dance"). A Japanese line ends without 「。」.
