# Fonts

Every font file in this folder is openly licensed and may be redistributed. The table is read by
`test/fonts.test.mjs`, so keep one row per file.

| File | Font | Designer | Licence | Licence file | Source | Package | SHA-256 |
|---|---|---|---|---|---|---|---|
| `LeagueGothic-Regular.woff2` | League Gothic Regular | The League Gothic Project Authors | OFL-1.1 | `LeagueGothic-OFL.txt` | https://github.com/theleagueof/league-gothic | `@fontsource/league-gothic` 5.3.0, `files/league-gothic-latin-400-normal.woff2` | `44dceee4d918f5928d05ad0711d17e1edd421ce7fd7bed91d05642d8d693a8b1` |

League Gothic is used for all card and interface text. It is declared in `src/index.css` and
served from this site, so no page asks Google Fonts or any other host for a font.
`test/fonts.test.mjs` fails if a stylesheet, `@import`, `@font-face` or font preconnect in `src/`
or `public/` points at another host.

## Where the file comes from

`LeagueGothic-Regular.woff2` is copied unchanged from the npm package `@fontsource/league-gothic`
5.3.0 (the file `files/league-gothic-latin-400-normal.woff2`; Fontsource takes it from Google
Fonts, font version 2.001), and `LeagueGothic-OFL.txt` is the `LICENSE` file of the same package.
The package is not a dependency of the site. Only the Latin subset is kept: every character in the
card data and the interface is in it (ASCII and `·`, `–`, `—`, `’`). The package's `latin-ext`
and `vietnamese` files are left out because no card, mech or label uses a character from them.
To check or update the file:

```sh
npm pack @fontsource/league-gothic@5.3.0 && tar xzf fontsource-league-gothic-5.3.0.tgz
sha256sum package/files/league-gothic-latin-400-normal.woff2
```
