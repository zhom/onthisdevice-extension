# Contributing

Open an issue before a large change. Small fixes can go straight to a pull request.

You need Node 22 or later and `zip`.

```sh
npm ci
npm run types
npm run lint
npx playwright install chromium
npm test
```

`npm test` uses the live site. `SITE=http://localhost:4321 npm test` uses another copy of it. The
Firefox tests run when `FIREFOX` and `GECKODRIVER` hold the paths of both programs.

Texts are in `scripts/locales.mjs`, one row for each text with all 11 languages.

## Contributor License Agreement

By contributing, you agree to the
[Contributor License Agreement](CONTRIBUTOR_LICENSE_AGREEMENT.md). You keep all rights to your work.
Tick the box in the pull request description.
