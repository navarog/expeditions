# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Testing

There are three kinds of checks. None of them changes the app.

**Card data** (`test/`, Node's built-in test runner, no browser):

```sh
npm run test:data
```

This runs every `test/**/*.test.mjs` file. `test/data-contract.test.mjs`
checks `src/assets/cards.json` and `src/assets/mechs.json` against what the app reads: required fields and allowed values for each card type and for mechs, ids that match each entry's position, an icon file for every icon a card draws (including `[Icon]` tokens in card text), and no unused image files. (`test/card-counts.test.mjs` checks the counts against the rulebooks and, for Duel of Meloch, against the set's card layouts; `test/duel-of-meloch.test.mjs` holds each card of that set to what its layout prints: name, kind, number, worker, symbols and coins, the two location numbers a quest of the set prints, and every text, written out.)
`test/fixtures/card-ids.json` records which card each id means. If a change
to an existing id is intended (a corrected name, say), update it with
`UPDATE_CARD_IDS=1 npm run test:data` and commit the file. Adding cards needs
no update. Known data problems are listed at the top of
`test/data-contract.test.mjs`; delete an entry once the card is fixed.

`test/names-as-printed.test.mjs` holds three names and one sentence to what
the cards print: item 012 is Awakened Shard in two words, quests 055 and 063
have the printed apostrophe in "Tarkovsky’s", and item 002 says "guile" with
a small letter. It also runs the page's search for what a visitor types
instead (the keyboard's apostrophe, no apostrophe, the name of item 012 as
one word) and fails if one of those cards is no longer shown.
`e2e/names-as-printed.spec.mjs` checks the same titles in the browser.

`test/search-every-match.test.mjs` holds the text search to every match: a
search text shows each card that has it, however many there are. (The index
gives a hundred matches where it is asked for no number, and "gain" and
single letters have more.)

`e2e/duel-of-meloch.spec.mjs` reads every card of Duel of Meloch on the
page, at a desk's window and a phone's, in English and in every language of
`e2e/languages.site.mjs`: each card shows its name, its number and its texts
letter for letter as the data and the language's file hold them, each symbol
in its place, the set's mark, and no mark of a text on a line under the
symbol it follows. A card of each kind is looked at more closely (the kind,
the worker, the coins, a quest's two location numbers inside their disc). It
also checks the set in the panel and in the address (`?expansion=duel`),
that a link from before the set opens the list it opened, and that each mark
of the panel takes a click at its middle on a first visit.

`test/sentences.test.mjs` holds the sentences of a meteorite's ability
(`src/card/sentences.mjs`): the card draws them one by one and ends the line
in front of the meld mark, and no full stop is lost, however many sentences
stand in front of that mark. (The card drew every second one only, which
showed on the first meteorite with two.)

**Browser smoke tests** (`e2e/`, Playwright) against the production build,
served locally under `/expeditions/`, at 1280×800 and 390×844:

```sh
npx playwright install chromium   # once; on a fresh Linux machine add --with-deps
npm run build
npm run test:e2e
```

They fail on console errors or broken requests for the site's own files.
Every request to a host that is not the site's own is stopped before it
leaves the browser, the counter's too (see "Counting visits"): no test ever
reaches the real count address. A request to a host of Google Analytics,
which the site no longer uses, fails the test that made it, with a message
of its own (one check in `e2e/fixtures.mjs`).

`e2e/no-analytics.spec.mjs` and `test/no-analytics.test.mjs` hold that the
site does not use Google Analytics and asks nothing. The browser test shows
the build as the published site to a first visit and to a browser that
answered the question of earlier days, with yes (and with cookies of
Google's tag beside the answer) or with no: no host of Google Analytics is
asked for the list, for a card or when a language is picked, and nothing on
the page asks anything, above the cards or in the footer, in English and in
every language the site ships. The data test reads the files: no file of
the repository and no built file names a host of Google Analytics, a word
of its tag or a measurement id, but for that test itself and the one check
of the fixtures; and no language file has one of the five texts the
question and its button had.
`e2e/leftovers.spec.mjs` and `test/leftovers.test.mjs` hold what the site
removes at the next visit after such an earlier one
(`src/leftovers/leftovers.mjs`): the answer, whatever it holds, and the
cookies of Google's tag on the host's path `/`. A kept language, a sister
site's answer and every other cookie stand; no mark is kept, and a second
page load writes nothing and removes nothing.
`e2e/kept-in-browser.spec.mjs` walks the site (a first visit, a search and
each filter, the cards, a language picked, a link that names one, the note
on a translated text and its form, an address with `q`, Back and Forward,
a link to a sister site) and after each walk compares what the
browser holds, and which hosts were asked, with one list, `e2e/kept.mjs`: a
first visit leaves nothing, and a picked language is the one thing kept.
`e2e/count-line.spec.mjs` holds the footer's line about the count, with its
link to "What is counted" below, where visits are counted, and tries that
link at its own middle. On a phone that line can take two rows (it does at
320px wide, and at 390px in some languages): the spec holds it to one row
or two at 390 and 320px wide in every language the site ships, with the
link in one piece. Where nothing is counted (a local build, a copy under
another host name) the footer has no such line and no link.
`src/leftovers/`, `e2e/kept.mjs` and those specs and data tests are the same
in the three React repos; `test/count-pins.test.mjs` pins them, like the
footer's list of sites; `e2e/kept.site.mjs` holds what differs between
them. `test/what-is-counted.test.mjs` holds the sentences of "What is
counted" below (the count's two, the paragraph about Google Analytics, and
what is kept in the browser against the list of `e2e/kept.mjs`), the
footer's link to that part, and that no document, the comment over the
count lines of `public/index.html` or the tests' settings still says that
a question or the page tells what is counted.

`test/count.test.mjs` and `e2e/count.spec.mjs` check the count without
cookies ("Counting visits" below). The data test runs the sender with
stand-ins for the browser: the request a page load sends for the visit,
letter for letter, and the one for its page view; the host alone of the page
a visitor came from; nothing on a local
build, on a copy under another host name, inside a frame or without a count
address; and that the count address stands in one place. The browser test
shows the build as the published site. The published address is answered
from the build folder and the counter by a stand-in inside the test, so
neither is ever asked. It holds that nothing of the page's address, its
title or the referring page but its host is in a request, that a request
carries no cookie and no referrer header and that no cookie of the answer is
kept, that using the page sends nothing more, that a counter which fails
changes nothing for the visitor, that a hidden page waits and a frame sends
nothing, and that the footer says that visits are counted exactly where a
count is sent. Each of these
has a control beside it that makes the stand-in speak.
`src/count/count.mjs` and that spec are the same in the three React repos
and pinned by `test/count-pins.test.mjs`; `e2e/count.site.mjs` holds what
differs between them.

`test/address.test.mjs` and `e2e/address.spec.mjs` check the view in the
address. The search text, the kinds the count chips choose and the expansions
are kept in the query string (`?find=vanquish&kind=quest&expansion=base`;
the expansions are `base`, `gears` and `duel`), so
a link shows the same list, a reload keeps it, and Back and Forward step
through the changes. The data test covers writing and reading
(`src/search/address.mjs`): every switch there and back, defaults left out,
broken values ignored, and
parameters of others kept. The browser
test covers a reload, a copied address in a fresh browser, Back and Forward,
and a browser that refuses to change the address. It also checks that a link to a sister site names
only this site, not the view, as the page a visitor came from while the
address holds a view.

`test/count-chips.test.mjs` and `e2e/count-chips.spec.mjs` check the count
chips beside the search field. With every kind in the list a click on a chip
shows its kind alone; after that a click adds a kind or takes one out, and
taking out the last one brings all back. The line under the chips says in
words which kinds are shown and has "Show all"; a search that finds nothing
because its matches are of a kind that is not in the list says so above the
cards and offers that kind in one click. The data test covers the rule for
every selection (`src/kinds/kinds.mjs`), the words the page says, and that
every click leaves a view the address writes and reads back as before. The
browser test clicks every chip at both sizes and with the keyboard, reads
the names and states a screen reader is given, measures the contrast of the
chips' text in every state and of the line round a picked chip (with
`e2e/contrast.mjs`, see below), clicks each chip at its middle on a first
visit, checks that the chips do not move when the line under them comes and
that a press on a chip shuts its tooltip, and opens links that leave kinds
out. On a touch screen a chip takes a press anywhere in the 44 px round
its middle: the test taps the four corners of that area for every chip
and the middle between two chips, and checks that with a mouse a chip
takes a click on itself and no further.
`src/kinds/` and that spec are the same in the
three React repos and pinned by the data test; `e2e/count-chips.site.mjs`
holds what differs between them.

`e2e/search-label.spec.mjs` checks that the label of the empty search field
is whole, in English and in every language the site ships, from 320 px wide
to a desk: under 600 px the field has the first line of the panel's header
to itself and the chips stand under it, and under 360 px the label is drawn
in 16 px letters (`src/search/Search.css`), where beside the chips the field
was shorter than its label, which then ended in "…".
From 700 px the panel is no narrower than 630 px, which leaves the field its
full 270 px beside the chips; the longest label, German, is 268 px wide.
`e2e/search-label-moving.spec.mjs` holds the label at moments of its way up
and down, under 360 px: it is whole at each, and its letters go one way.
`e2e/search-label.spec.mjs`, `src/footer/Footer.jsx` and `src/footer/Footer.css`
are the same in the three React repos; `test/shared-files.test.mjs` pins their
checksums.

`test/typo-search.test.mjs` checks the name suggestions (`src/suggest/`):
when a search finds nothing, the closest names are shown under a note that
says they are a guess. It runs the site's own text search over the typo set
in `test/fixtures/typo-search.json` (misspellings of every name, made by
`node scripts/typo-fixture.mjs`) and fails if fewer of them find their entry
than when the suggestions were added, or if a control query returns anything
other than what it did before (`test/fixtures/typo-controls.json`).
`src/suggest/` and `scripts/typo-fixture.mjs` are the same in the three React
repos and pinned by that test; `e2e/typo-search.spec.mjs` checks the note in
the browser.

After an intended change to the card data (a new card or tile, a corrected
name) that test fails on purpose, because the typo set, its counts and the
control results move. In the commit that changes the data, and never in one
that changes the search code, run:

```sh
node scripts/typo-fixture.mjs             # rewrite the typo set
UPDATE_TYPO_SNAPSHOT=1 npm run test:data  # re-record test/fixtures/typo-measured.json and typo-controls.json
```

and read the diff of those two files: it shows what the data change did to
the search. The test itself, the same in the three repos, does not change.

`e2e/readable-text.spec.mjs` checks that the search field's own text can be
read while the field is in use: its label and the hint in the empty field.
It reads the colours the browser computed for each text and for the ground
under it and requires the contrast line of WCAG 2: 4.5:1, or 3:1 for large
text. The count chips beside the field and the faces of the cards are not
looked at. A text the reading cannot judge fails the check too: one over a
picture or a gradient, or one whose colour is written in a way it does not
read (`oklch()`, for one). `e2e/contrast.mjs` does the reading, and
`e2e/contrast.spec.mjs` holds it against colours whose contrast is known;
both are the same in the three React repos and pinned by
`test/readable-text.test.mjs`.

`e2e/expansion-icon.spec.mjs` checks the expansion's icon on the cards: for
each expansion, in English and in every language of
`e2e/languages.site.mjs`, each card and mech mat of the expansion has its
icon inside its own card, a pixel or more from the card's other symbols and
from every line of its texts.
The icon stands at the card's right edge, under the type symbol, and on a
quest and a meteorite, whose right edge is full, at the left edge
(`.expansion-icon` and `.expansion-icon-left` in `src/card/Card.css`).

`e2e/ability-coin.spec.mjs` checks the end of an item's ability against the coin that lies on the lower right corner of its box: in English and in every language of `e2e/languages.site.mjs`, no line and no symbol of the ability is under the coin or its number, outside its box or the card, or on another part of the card.
The text ends with room for the coin, and where the room does not fit behind the last word, the word goes to a new line with it (`.coin-room` and `.keeps-next` in `src/card/Card.css`, `src/card/lastWord.mjs`).

`e2e/card-number.spec.mjs` checks the number of an item, a quest and a meteorite against the round emblem it is printed on: in English and in every language of `e2e/languages.site.mjs`, the emblem stands on the lower edge of its row and the number on the emblem's lower rim, also where the ability's box is higher than the emblem.
The emblem of a card with a number stays at that edge whatever the box's height (`.worker:has(+ .card-id)` in `src/card/Card.css`); the check reads the layout, not what is drawn behind the digits.

**Visual comparison** of two builds, for example `master` and your branch.
It takes the same screenshots of both, then writes
`visual-diff-report/index.html` with the images side by side and the share
of changed pixels per view. It only reports; it does not fail. It compares
pixel by pixel without lining content up, so a small shift high on the page
(a taller header, say) marks everything below it as changed; the side-by-side
images show the cause.

```sh
git worktree add ../expeditions-base master
(cd ../expeditions-base && npm ci && npm run build)
npm run build
npm run visual:diff -- --base ../expeditions-base/build --head build
git worktree remove ../expeditions-base
```

## What is counted

The footer's link "What is counted" leads here. One thing counts visits;
"Counting visits" below has every detail.

**A count without cookies**, at GoatCounter, for every visit to the
published site:

> Every visit is counted without cookies by GoatCounter: a page view, the
> site you came from, your country. That count stores nothing in your
> browser.

Page views are counted only while they are switched on for the site
("Counting visits" below says where). While they are off, the sentence is:

> Every visit is counted without cookies by GoatCounter, with the site you
> came from and your country. That count stores nothing in your browser.

**The site no longer uses Google Analytics.** It was taken out with the
change of 12 December 2026, and with it the question the page used to ask.
A browser that still holds cookies of Google Analytics from an earlier
visit, or the answer to that question, has them removed at its next visit
to the site.

**What is kept in your browser** is one thing, and only once you pick a
language: the language you picked, under the name `expeditions.language` in the
browser's local storage. It stays until you pick another or clear the
site's data in the browser, and the site sends it to no one else. Nothing
else is kept: no cookie, and nothing in any other storage of the browser.

`test/what-is-counted.test.mjs` holds these sentences, the last paragraph
against the list the browser tests compare a visit with (`e2e/kept.mjs`).

## Counting visits

One thing counts visits.

**A count without cookies** runs for every visitor of the published site.
It is kept at GoatCounter, an open-source counter, in an
account of the site's owner. `src/count/count.mjs` is the whole of it; no
script of the counter's is loaded.

What the site sends, once for each page load, when the page is first seen:

| | |
|---|---|
| To | `https://navarog-expeditions.goatcounter.com/count`, as a `POST` without a body |
| `p=/` | that the site was opened; the same fixed word for every visitor |
| `r=<host>` | only for a visitor who came from another site: that site's host and nothing after it (`https://boardgamegeek.com`). A sister card search is named by its address without its view |
| Also to | `https://navarog.goatcounter.com/count`, as a second `POST` without a body: the page view (below) |
| `p=expeditions-view-list&e=true` | that the list of cards was opened, under the site's name and with the counter's mark of an event; the same fixed words for every visitor, and no `r` |
| `b=153` | in both, only from an automated browser, which says that it is one; the counter does not count it |

Never sent: the page's address, the search, the filters, the fragment, the
page's title, the screen size, and anything about what a visitor does on the
page. Each request is made so that the browser sends no cookie with it, keeps
none from the answer, and names no referring page in its headers. The count
sets no cookie and writes nothing to any storage of the browser.

What a browser adds to any request by itself, and no site can take away: the
internet address it connects from, its name and language (`User-Agent`,
`Accept-Language`, and in Chrome and its relatives the short `sec-ch-ua`
lines that name the browser and the system), and the host of the site the
request was made from (`Origin`, which holds no path). The counter makes the
country from the internet address, and tells one visit from the next by the
address and the browser's name. What it keeps of these is set in the
counter's own settings, not in this repository.

**Only the published site counts.** The sender sends nothing unless the page
is at `navarog.github.io`, and nothing inside a frame. A local build, a
preview and a copy of this repository published elsewhere count nothing.

**The count address is one line** of `public/index.html`:
`<meta name="count-visits" content="…" />`. Without that line nothing is
counted, and nothing else has to change: the tests pass with it and
without it.

**Page views are counted too.** The line under it,
`<meta name="count-views" content="https://navarog.goatcounter.com/count" />`,
holds the address of a second counter, one that keeps no sessions and is
shared by the card searches. Every page load also sends
`p=expeditions-view-list&e=true` there. The name begins with the site's own
because the counter is shared. Emptying the line (`content=""`) switches
page views off: nothing is sent for one, and nothing else has to change.
The page says the same with page views and without ("What the page says"
below).

**What the page says** follows what is sent, and nothing else
(`counting()` and `countLine()` in `src/count/count.mjs`). Where a count is
sent, the footer says so in one short line, "Visits are counted with
GoatCounter, no cookies.", with a link to "What is counted" above. Where nothing is
counted (a local build, a copy on another host, a page without the line
above) the footer has no such line and no link. So a build
never says that visits are counted while none is, or the reverse. The
footer's line is the same with page views and without; "What is counted"
has the sentence for each.

**Google Analytics is gone.** Until 12 December 2026 it counted visitors
who had said yes to a question on the page; neither the tag nor the
question is in the code any more, and the page asks no host of Google for
anything. `src/leftovers/leftovers.mjs` runs once when the page loads and
removes what such a visit left in the browser: the entry
`expeditions.analytics-choice` of `localStorage`, whatever it holds, and the
cookies of Google's tag (`_ga`, `_ga_<id>`, `_gid` and every name that
begins with `_gat`). Those cookies lie on the path `/` of the host, which
every site of that host shares, so they go for the sister sites too. It
keeps no mark of having run: a page load that finds nothing writes nothing.
`CLAUDE.md`, "Google Analytics, taken out", names the day after which those
lines may go.

## Languages

The site is in English and can be shown in three more languages:

| Language | In English | Code | State | Card texts left in English |
| --- | --- | --- | --- | --- |
| Deutsch | German | `de` | shipped | 1 of 213 |
| español | Spanish | `es` | shipped | 0 of 213 |
| italiano | Italian | `it` | shipped | 0 of 213 |

**Each is a machine translation that no person has read.** A script checked
every text and a language model read it. The game's terms in each language
are a model's proposal, not the publisher's, and no text of a printed
edition is in any file. A text may be wrong; when in doubt, the English text
counts.

**The two states.** A language is `shipped` while its file leaves at most 2
in 100 of the card texts in English, and `listed` over that. The count is of
the card texts that have a word, each English text once however many cards
have it. A name is not counted (names stay English on this site), and
neither is a text of symbols only. A shipped language is in the picker and
is offered in one line to a browser that asks for it. A listed one is in the
picker with the tag "partly translated" and is neither shown nor offered.
`test/language-files.test.mjs` counts each file, and holds the list and the
table above against the count.

**What a visitor sees.** Every visitor, one who reads English too, sees the
picker's button at the far end of the row under the search panel. Each load
asks for two things more than the English-only site did: the list
(`i18n/languages.js`) and the small part of the site's script that fetches
it. No language's file is asked for until its language is shown. No language
is shown by itself: a browser that asks for one of the three gets the
English page with one line that offers the language, in the language's own
words, and one button. A press on it, a pick in the picker or an address
that names the language (`?lang=de`) shows the page in it. The names of
cards and mechs stay English, and so do two sentences of the interface: that
the site is not an official app, and whose the game is. One more is English
for now, the footer's sentence on what is kept for a language (see "What is
kept"): it was written after the files were made, and no file has it yet
(`NOT_YET` in `test/language-files.test.mjs`). A card text that a file lacks
is shown in English, as the English page draws it and with no mark to see
(see "A text left in English").

**The files are made outside this repository**, by the tools that
translate, each with its entry of the list, and are not edited by hand: a
file is replaced whole, and so is the list. A correction comes through the
form (see "A better translation"), not as an edit of a file here.
`test/language-files.sha256` holds the SHA-256 of every file under
`public/i18n/`, and `test/language-sums.test.mjs` fails on a file that was
changed, is gone or is not in that list, with a message that says where a
correction goes. After the files were made again, a maintainer runs
`node scripts/language-sums.mjs`, which writes the list anew (with `--check`
it only compares), and commits the list with the files.

One change was made to the files in this repository, on 10 Dec 2026, when
the question about analytics became one line. Each file got three texts of
the interface: the question's line, which is the file's earlier line
without its word for "too"; the footer's line about the count; and the
words of the link after it. The last two are a machine's translation that
no person has read, like the rest of the file. Each file lost the four
texts that the page no longer shows. The next time the files are made they
are replaced whole, as always, so what they are made from needs the same
change by then, the three texts in and the four out:
`test/language-files.test.mjs` fails on a file with a text the site no
longer asks for, and on one without a text it asks for.

A second change was made the same way on 12 Dec 2026, when the question
about analytics left the page. Each file lost the five texts of the
question and of the footer's button: "May Google Analytics count your
visit?", "May we count your visit?", "Accept", "Decline" and "Analytics
choice". A script took exactly those five lines out of each file, and no
text came in. What the files are made from needs the same removal before
they are made again.

A third change was made on 29 Dec 2026, when the cards of Duel of Meloch
came into the site. Each file got the texts of that set's 32 cards, under
the ids 122 to 153: every card's ability, the text up each meteorite's bar
and each item's benefit. It also got the set's name for its mark, among the
interface's texts (`dm expansion`) and among the symbols' names
(`dm-expansion`). All of them are a machine's translation that no person
has read, and each card's entry names its texts in `m`, like the rest of
the file. A script put them in and changed no line that was there. What the
files are made from needs the same texts before they are made again.

The rest of this section says how it works: the lookup, the files, the
picker, what is kept, a first visit, the note on a card that says which of
its texts are not the printed edition's, and the address.

**The lookup.** Every text of the interface goes through
`src/i18n/i18n.mjs`, which has no dependency. English is what the code
says: a text is looked up by its English wording, and a language that has no
translation for it shows the English. A component gets the lookup with
`useT()` (`src/i18n/language.js`) and is drawn again when the language
changes:

- `t("Close")` is the text in the language shown;
- `t("Team {number}", { number })` puts values in by name;
- `t.plural(count, "{count} ruling", "{count} rulings")` takes the form the
  language has for that count;
- `t.rich("see the <page>{game} page</page>.", { game, page: (parts, key) => … })`
  keeps a link inside its sentence, wherever the language puts it. It gives
  the text as a list of pieces, each value a piece of its own, which is how
  the page was put together before. The links above the cards and in the
  footer go through it: a browser draws the line under a link piece by
  piece, and only from the same pieces are they drawn to the pixel as they
  were;
- `t.symbol("Egg")` names a card symbol for those who cannot see it;
- `t.upper(name)` writes in capitals by the language's rules, and
  `t.sentenceEnd` is where it ends a sentence;
- `t.list(["a", "b", "c"])` writes words as a list, by the browser's own
  rule for the language (`Intl.ListFormat`). English is written by two
  texts of the lookup, `{list}, {next}` and `{list} and {last}`, as the
  site wrote it before ("a, b and c"; the browser's English puts a comma
  before "and"). A language the browser has no rule for is written by the
  same two texts and can translate them;
- a note after a bar tells two texts apart that read the same in English
  and are not the same thing. On Expeditions `t("mechs")` is a kind's name
  in a list, and
  `t.plural(count, "mech|after the number on its chip", "mechs|after the number on its chip")`
  the word after the number on a chip, which a language may say another
  way. The note is part of what the text is looked up by and is never
  shown.

Call the lookup `t` and write a text out in double quotes where it is
looked up. `node scripts/i18n-texts.mjs` reads the texts off the code that
way and lists them; a table of labels is therefore a function of `t`
(`typeName(t, type)` in `src/card/words.js`); the words of each count chip are one
too (`says(t)` in `KINDS`, `src/search/Search.jsx`).

Not through the lookup, on purpose: the page's title, its description and
the preview texts in `public/index.html` (see "The title and the links"
below); the
site's name for a home screen (`manifest.json` and the tag beside it in
`index.html`); the `<noscript>` line, which is shown only where no script
runs; the names of the games; the Roman numeral of a team; and numbers.

Words that are drawn in a picture stay as drawn in every language: BASE, GC
and DM on the three expansion icons (`src/assets/icons/core-expansion.webp`,
`gc-expansion.webp` and `dm-expansion.webp`), under the search field and on
every card of an expansion. Their `alt` texts are looked up.

**A language is a file**, `public/i18n/<code>.js`, named in the list
`public/i18n/languages.js`. The browser fetches them with its own
`import()`: the list on every load, and a language's file only when the
page is shown in that language. A file looks like this:

```js
// public/i18n/languages.js
export default [
  {
    code: "de",
    name: "Deutsch", // in the language itself
    english: "German",
    rulings: false, // this site has no rulings, so no language has a rulings file
    state: "shipped", // "listed" for a language that is only partly there
    edition: "…", // the printed edition its texts are from, where there is one
    // read: "…",  who read a sample of it and when, where somebody has
    // offer: "…", the sentence that offers it on a first visit, in the language
    // dir: "rtl", for a language written from right to left
  },
];

// public/i18n/de.js
export default {
  language: "de", // for <html lang>
  // dir: "rtl",        for a language written from right to left
  // sentenceEnd: "。", where a sentence does not end with "."
  texts: { Close: "Schließen", "{count} rulings": { one: "…", other: "…" } },
  symbols: { Egg: "Ei" },
  cards: { 17: { name: "…", ability: "…", m: ["ability"] } },
  // machine: true,     the interface's texts are a machine's translation
};
```

**Card texts** are laid over the English cards by the card's id
(`src/search/catalogue.js`): `name` and `ability`, a meteorite's `meld`, a mech's `note` and an item's `benefit` (what a quest gives is a list of symbols). Nothing else of a card can be
changed by a language. The text search and the name suggestions are built
from the texts shown, so a search finds what is on screen.

**Where English was read as a pattern**, the pattern is now the language's:

- A meteorite's ability is broken into lines where the language ends a sentence, its `sentenceEnd` (`renderImagesInText()` in `src/card/Card.jsx`).
- The text up a meteorite's bar has the strip under the emblem for its room, which is about as long as the longest English text. A longer text is drawn smaller by as much as it is too long, on one line, and never in a letter smaller than a mech's notes (`src/card/useBarFit.js`, `.meld-fit` in `src/card/Card.css`); English is drawn as it was, and `e2e/meteor-bar.spec.mjs` holds every language of the list and made-up texts twice as long.
- A search that finds nothing offers the closest names also for a text in a
  script without capitals (`src/suggest/suggest.mjs`).
- The count chips beside the search field (`src/kinds/`) put their
  sentences together the English way: the plural by the count being one, a
  list joined with ", " and " and ", and a tooltip's first letter made
  small to stand after a colon. Each sentence is now one text of the
  lookup, whole: a chip's name for a screen reader, its tooltip, the line
  under the chips, the two notes for an empty list and their button. A
  count takes the form the language has for it, and a list is written by
  `t.list`. A chip's own words come through the lookup too: `says(t)` of
  each kind in `KINDS` (`src/search/Search.jsx`) gives them, and
  `test/i18n.test.mjs` holds them against `one`, `many` and `tip`, which
  say the same in English.
  The word on the mechs' chip takes the form the language has for its
  count as well.

**Adding a language** takes its file in `public/i18n/` and its entry in
`public/i18n/languages.js`, both as they were made together, and its line in
`e2e/languages.site.mjs`, which says what the site ships: each language's
code, its state and whether it has a rulings file. The list and that file
are written by one script from the entries, not typed.
`test/languages.test.mjs` holds the list against that file, and the folder
against the list: a file for each language and no other.

The page says that the site has languages with the line
`<meta name="site-languages" content="on" />` in `public/index.html`. That
line is the switch. Without it the site is English to everybody but an
address that names a language of the list: the list is not asked for
otherwise, no picker is drawn, the browser's languages are not looked at,
and nothing is kept or read for a language (`MORE` in
`src/i18n/visitor.js`).

**The picker** (`src/i18n/LanguagePicker.jsx`) is a button at the far end
of the row under the search panel, also where that row wraps: a globe and
the language's own name, or its code on a window under 700px. Its panel has a search field, "Your
languages" (the one in use, the browser's languages that the site has, and
English, always) and then every language by its own name, with the English
name beside it: in two columns that are read across on a wide window, as a
sheet at the foot of a narrow one, and of one under 560px high. The panel
hangs under the button. Where the window has less than 320px under the
button and more above it, as on a low window, it
stands above the button; and where the
window's edge is in its way it is moved sideways. So it is inside the
window wherever the button stands. There are no flags. A language whose
`state` is `"listed"` carries the tag "partly translated". The arrow keys go
through the rows, Enter picks, and Escape closes the panel and hands the
keyboard back to the button. A row is a `<button>`, not a link: a link would
hold the language in its address (see "The title and the links").

**What is kept** is a visitor's choice of a language and nothing else: its
code, in `localStorage` under `expeditions.language`. A choice is a pick in the
picker or a press on a button of the first visit's line, and "English" is a
choice like any other. It is written when it is made and read each time
the page loads, and the address stays plain. A language the site showed by
itself is not a choice and is not kept, and neither is one that a link
names; a first visit without a pick writes nothing. No cookie is written
(`src/i18n/visitor.js`). Until 12 Dec 2026 a choice was kept only once the
question about analytics had an answer, and was held in the address until
then; that rule left with the question.

The footer says it to the visitor in one sentence, after the notice and
before the footer's last line, on a site whose page says that it has
languages: "A language you choose is kept nowhere but in this browser, and
the site sends it to no one else. Clearing this site's data in the browser
removes what was kept." It holds in each case above: with the one name in
`localStorage`, and in a
browser that refuses to keep anything, where a choice lasts for the page
view. The site has no code that takes the name out again; the browser's own
clearing of the site's data does. Two things the sentence does not speak of:
the page asks the site's own host for the file of the language it shows, as
it asks for every other part of the page, and "Suggest a better translation"
opens GitHub's form with the language in its address, at the visitor's own
press. A change of what is kept or sent for a language is a change of this
sentence, and the reverse; `e2e/footer.spec.mjs` holds its place and each of
its three statements.

**A first visit.** Without a choice the site looks at the browser's
languages (`navigator.languages`), in the browser's order
(`src/i18n/languages.mjs`). A language that a printed edition or a reader
stands behind (`edition` or `read` in the list) is shown by itself, with one
line under the search panel, in that language: "Shown in Deutsch, the
language of your browser.", with the buttons "English" and "Keep Deutsch".
Any other shipped language is offered in one line while the page stays
English, in the language's own words where the list has the sentence
(`offer`), with one button. No language of this site has an `edition` or a
`read`, so each of them is offered and none is shown by itself. A language
that is only listed is neither shown nor offered. The line goes when a
choice is made. A browser that asks for
English sees none, and neither does an address that names a language
(`src/i18n/FirstVisit.jsx`).

**Where a text came from.** A language's file says of each card text where
it came from, beside the text: `m: ["ability"]` lists the texts a machine
translated, and `c: { name: "Wikidata" }` credits a text to somebody:
`"Wikidata"` for a species' usual name, any other credit for players' own
wording. A text with neither is the printed edition's. The texts are
a card's `name` and `ability` (the note calls them "Name" and "Ability"), and a meteorite's `meld`, a mech's `note` and an item's `benefit` ("Card text"). `machine: true` at the top of the file says that the interface's
texts are a machine's.

In the three languages of this site every text a file gives a card is a
machine's and is named in the card's `m`, no file gives a name, and no text
has a credit. So every card with a text in the language has the ⓘ, and no
box says that the other texts are from the printed edition
(`test/language-files.test.mjs`).

A card with at least one text that is not the printed edition's gets one ⓘ
(`src/i18n/TranslationNote.jsx`), in a strip of room under the card, at its
right end: nothing is drawn inside the card's frame, and a card that is
printed throughout has no mark. Its box has a row for each such text (what
the text is called, what it is, and a button for a better translation), then
one sentence: "A machine translated the texts named here, not the publisher.
They may be wrong. When in doubt, the English text counts." where a machine
translated at least one of them, and "The texts named here are not the
publisher's. They may be wrong. When in doubt, the English text counts."
where none is a machine's (a name from Wikidata, players' wording). Then
"The other texts on this card are from the printed edition." where the card
has some.
While the box is open the texts it names are tinted on the card, and "Show
the English text" puts those texts, and no others, into English, marked
`lang="en"`. The box floats beside its card: under it, above it where there
is no room below, else at its right or its left. On a window with room on no
side it lies over a part of its own card. On a phone a card of this site fills most of the window, so there the
box often does, and follows its card when the page is scrolled.

**A text left in English.** A text of a card that the language's file does
not carry is the English one. The page draws it as the English page does and
says on its element that it is English, with `lang="en"` and `dir="ltr"`: a
screen reader reads it as English, and a language written from right to left
does not turn it. A meteorite's ability is then cut where English ends a
sentence, and the symbols of any such text are named in English. The
catalogue tells it once, when it lays the language over the English card
(`leftInEnglish` in `src/i18n/provenance.mjs`), and `textMarks` and
`lookupFor` hand it to the card. Such a text has no note and no mark of one:
the note names translations, and this is none. Three things are as they
were: a text of symbols only, which is no language's; a name, which stays
English with nothing said of it (`NAMES` in `src/search/catalogue.js`); and
every element of the English page. `test/translation-note.test.mjs` holds
the rule, and `e2e/i18n.spec.mjs` draws a meteorite's ability with and
without the language's text.

In a language that has machine translation the footer says the rule in one
sentence, "Card names and texts come from the printed edition where one
exists. Everything else is machine translation, marked ⓘ on the card.", with
the ⓘ drawn as the icon the cards carry, and a button that opens the form
with the language alone.

Every note of the site opens, closes and is read the same way (`src/note/`):
a look while the pointer rests on the ⓘ or the keyboard is on it, a press to
keep it open, Escape or a press elsewhere to shut it, one note at a time.

**A better translation.** "Suggest a better translation"
(`src/i18n/Correction.jsx`) is a `<button>`. A press puts together the
address of the repository's form (`.github/ISSUE_TEMPLATE/translation.yml`)
with what the visitor was looking at filled in: the language, the card's id,
the text's key in the language's file, and the text as it is shown, which is
left out when the address would reach 2,000 characters
(`src/i18n/correction.mjs`). The form opens in a new tab that gets no handle
on this page; the suggestion, and where it is from, are the visitor's to
write. No element of the page ever holds that address (see "The title and the
links").

**The address.** `lang` is a parameter of the view (`src/search/address.mjs`), read
and written by one rule, the same on every card search:

- an address that names a language is shown in it;
- an address with a search text and no language is English: such links were
  shared from an English site and look for English words;
- an address with neither is in the visitor's own language: their choice,
  else the browser's where the site shows it by itself (see "A first
  visit"), else English;
- `lang` is written only where the address would be read as another
  language without it by this visitor, so a search in German is
  `?find=…&lang=de` and the English site's addresses stay as they are. A
  language that the address came with stays in it while the visitor has no
  choice kept.

A language the site does not have is shown in English and taken out of the
address.

**The title and the links.** The page's title is the same in every
language: nothing sets `document.title`, and the title, the description and
the preview texts are not texts of the lookup. No link on the page holds
the language in its address: a control that needs the language in an
address is a button that builds the address when it is pressed, as the
picker's rows, the buttons of the first visit's line and "Suggest a better
translation" are. Both were made so while the site used Google Analytics,
whose tag reads a page's title and the address of a clicked link; the
tests hold them still.

The count without cookies (see "Counting visits") learns nothing of the
language: what it sends is fixed in the code.

**Tests.** `test/i18n.test.mjs` checks the lookup, the rules of the
address, that every text handed to the lookup is written out, and the
places above; it is the same file in wyrmsearch, finsearch and expeditions
and pins the shared files (`src/i18n/`, `scripts/i18n-texts.mjs`,
`e2e/made-up-language.mjs`) by checksum. `e2e/i18n.spec.mjs` runs the
site in a made-up language that lives in the tests only (English in wide
letters, with its own full stop): every text on the page has to be in it,
the title has to stay, and the address has to follow the rules. The
count chips are tried on a first visit at 1280x800, 1000x800 and 390x844: what
each chip says to a screen reader and in its tooltip, the line under them,
both notes for an empty list and the buttons have to be in the made-up
language, word for word, and each chip and button is hit at its middle.

`test/languages.test.mjs` and `e2e/language-choice.spec.mjs` cover the list,
the picker, the first visit and what is kept: every case of the rule for the
store, with the store read after it; a pick kept from the moment it is made and read after a reload, a
language that a link names shown and not kept, a first visit that writes
nothing, and a browser that can keep nothing; the picker
by mouse, keyboard and finger, opened at the widths where its row wraps,
on a low window and with its button low in the window; and a first visit
at 1280x800, 1000x800, 768x1024, 1280x720 and 390x844, with every control
hit at its middle. `test/translation-note.test.mjs`
and `e2e/translation-note.spec.mjs` cover where a text came from, the note
on a card and in the footer, and the form: what the box says,
which texts are tinted and which turn English, that a card with a note
stands where it stood without one, the keyboard, a finger, what a screen
reader is told, and that the button fills the form and no element holds its
address. The first of the two browser files holds the count without cookies to
learning nothing of the language. These tests need every case of a
language (one that is shown by itself, one that is only listed, one with
printed texts, one with a credit), and the site's own languages are not all
of them, so they run with made-up
languages that live in the tests: `e2e/made-up-language.mjs` answers the
browser's requests for them, and writes the switch line into the page it
serves or takes it out. Nothing of them is in `public/`, and a test of each
kind holds that no made-up language can be reached on the build as it ships.
The four files are the same in wyrmsearch, finsearch and expeditions;
`e2e/translation-note.site.mjs` holds what differs, and
`e2e/languages.site.mjs` what the site ships.

The site's own languages have two files of tests, which are this site's
alone. `test/language-files.test.mjs` holds each language's file: that it is
one default export and says its language, that it gives the interface only
texts the code asks for, that every text it gives a card is the site's
card's and is named in the card's `m`, what its entry says, and its state by
the count. It does not judge a wording. `e2e/languages.spec.mjs` opens the
build as it ships: a browser that asks for English gets no line and asks for
no language's file; German goes the whole way on a first visit, at 1280x800,
1000x800 and 390x844 (the line with the list's sentence, a press, a card's
text, the box under its ⓘ, the footer's sentence, the address that names
it); every other language is offered, shown and read once. The site has no
listed language of its own: that case is held by the made-up languages
("a browser that asks for a language that is only partly there sees English
and no line" in `e2e/language-choice.spec.mjs`, with the tag in the picker's
panel) and by the count's own test, which takes texts out of a file until it
is over the line.

**Not here yet:** a mark to see on a text that is still English (a text a
language's file lacks says that it is English to a screen reader, and shows
nothing to the eye); and the layout for a language written from right to
left (`dir` is set on `<html>`, and `ltr` on a text that is shown in English,
on purpose or because the file lacks it; nothing more).

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

## Footer and sister sites

A short row of links above the cards and the footer after the last card link
the other card searches. The footer also says that this is not an official
Stonemaier Games app, in the words of Wingsearch's footer; nothing above the
cards says it (`e2e/footer.spec.mjs` checks both). A link of the row above
the cards stays whole where the row wraps (`.page-bar .site-note a` in
`src/App.css`): a link broken in two is not what lies at the middle of its
own box, so a press there misses it. The same test file reads every link's
box from 320 px wide to a desk, on a first visit, in English and in the
tests' made-up language.
A link to a sister site in the footer and a link of the footer's last line
stay whole in the same way, each as a box of its own
(`src/footer/Footer.css`); the same test file reads them, under a short list.
`src/footer/sites.json` lists the four card searches (Wingspan, Wyrmspan,
Finspan, Expeditions) with their addresses. The same file is in the
wyrmsearch, finsearch and expeditions repos, and `test/footer.test.mjs`, also
the same in all three, pins the whole list (`npm run test:data`). To change
an address, change `sites.json` and the list in `test/footer.test.mjs` in all
three repos.

## Licence and credits

The source code of this site is released under the [MIT licence](LICENSE).

Expeditions, its card text, card names, icons and artwork belong to Stonemaier Games and are not covered by the MIT licence. In this repository that means the card data (`src/assets/cards.json` and `scripts/cards.xlsx`), the mech data (`src/assets/mechs.json`), the images in `src/assets/` and the PNG masters of the icons in `scripts/icons/`, and the icons and link-preview image in `public/`, which `scripts/make-icons.mjs` makes from those images and from a screenshot of the site. It also means the card texts in the language files (`public/i18n/de.js`, `public/i18n/es.js` and `public/i18n/it.js`): each of those files holds the site's own interface texts and Stonemaier Games' card texts, both in a machine translation that no person has read, and the wording is a machine's, not Stonemaier Games'. This is an unofficial fan project. Stonemaier Games publishes its fan-content rules on its [Wingspan Fan Creations page](https://stonemaiergames.com/games/wingspan/wingspan-fan-creations/). This is not an official Stonemaier product.

The mech data comes from the rulebooks Stonemaier Games publishes for download on its [Expeditions rules page](https://stonemaiergames.com/games/expeditions/rules-faq/): the mech mats on page 1 of the Expeditions rulebook, and the mech cards with their starting power and guile on pages 4 and 7 of the Gears of Corruption rulebook.

The cards of Duel of Meloch (the ids 122 to 153) are entered from Stonemaier Games' card layouts of the set, "DoM_StartingCards_r1" and "DoM_DiscoveryCards_r7": what each card prints, as data. The set's mark (`scripts/icons/dm-expansion.png`) is the hexagon and the letters of those layouts. No card art of the set is in this repository; the cards are drawn on the site's own background like every other.

Credits:

- [League Gothic](https://github.com/theleagueof/league-gothic) by The League Gothic Project Authors, under the SIL Open Font License 1.1, not the MIT licence. The font file is served from the site itself, not from Google Fonts; `src/assets/fonts/README.md` lists it with its licence text and where it comes from.
- Built with React, MUI, Emotion and react-infinite-scroll-component (MIT licence) and FlexSearch (Apache License 2.0). Each library keeps its own licence.
- Started from [Create React App](https://github.com/facebook/create-react-app) (MIT licence).
