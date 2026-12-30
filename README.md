# onthisdevice browser extension

Right-click an image, a PDF or a text in Chrome, Edge or Firefox, and open it in a tool that runs in
your browser. The tools compress, convert, redact and read files on your own device. There is no
upload and no account.

It is the extension of [onthisdevice.com](https://onthisdevice.com), a set of 1,300 free file and
calculation tools. How to use it:
[onthisdevice.com/integrations/browser-extension](https://onthisdevice.com/integrations/browser-extension).

## What it adds

| Right-click | Menu item |
| --- | --- |
| An image | Compress it, remove its background, convert it, hide parts of it, read its text, or choose from all tools that take it |
| A link to a PDF, image, video, audio, CSV, JSON, DOCX or XLSX file | Open the file in a tool |
| Selected text | Hide the personal data in it |
| The page | Take a screenshot and redact it |

The toolbar icon opens a search over all tools. It also has the screenshot button, and opens the
file of the current tab.

The menu is in English, Spanish, Portuguese, French, German, Russian, Arabic, Hindi, Indonesian,
Japanese and Chinese.

## Permissions

- `activeTab` and `scripting`: read the image or file you clicked, or take the screenshot. They work
  only after your click and only in that tab.
- `contextMenus`: the menu.
- `https://onthisdevice.com`: give the file to the tool, and load the list of tools.
- Other sites: optional, and off. Some sites do not let a page read their files. The extension then
  asks for access to that one site.

Files can have up to 40 MB. For a larger file, save it and drop it on the site.

See [PRIVACY.md](PRIVACY.md).

## Build

The code ships as it is written: no bundler and no minifier. Only the manifest differs between the
two packages.

```sh
npm ci
npm run build   # dist/onthisdevice-chromium-1.0.0.zip and dist/onthisdevice-firefox-1.0.0.zip
npm run lint    # Mozilla's addons-linter
npm test        # see CONTRIBUTING.md
```

The lowest versions are Chrome and Edge 125 and Firefox 142.

## Star History

<a href="https://gitdebt.com/zhom/onthisdevice-extension?ref=readme">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.gitdebt.com/api/repos/zhom/onthisdevice-extension/chart.svg?theme=dark&animate=1" />
    <img alt="Cumulative GitHub stars for zhom/onthisdevice-extension over time" src="https://api.gitdebt.com/api/repos/zhom/onthisdevice-extension/chart.svg?theme=light&animate=1" />
  </picture>
</a>

## Contributors

<a href="https://gitdebt.com/zhom/onthisdevice-extension?ref=readme">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.gitdebt.com/api/repos/zhom/onthisdevice-extension/stats/contributors.svg?theme=dark&animate=1" />
    <img alt="Everyone who has landed commits in zhom/onthisdevice-extension, ranked by commit count" src="https://api.gitdebt.com/api/repos/zhom/onthisdevice-extension/stats/contributors.svg?theme=light&animate=1" />
  </picture>
</a>

## License

[MIT](LICENSE). The font Archivo is under the [SIL Open Font License](https://openfontlicense.org).
