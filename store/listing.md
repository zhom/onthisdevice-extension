# Store listing: onthisdevice 1.0.0

Build: `npm ci && npm run build`

- Firefox: `dist/onthisdevice-firefox-1.0.0.zip`
- Chrome and Edge: `dist/onthisdevice-chromium-1.0.0.zip`

## Fields for all stores

Name: `onthisdevice: file tools without upload`

Short description: the text `description` in `scripts/locales.mjs`, in each language.

Description:

> Right-click an image, a PDF or a text, and open it in a tool that runs in your browser. Nothing is uploaded, and you need no account.
>
> For an image: compress it, remove the background, convert it to another format, hide parts of it, or read the text in it.
> For a link to a PDF, image, video, audio, CSV, JSON, DOCX or XLSX file: open the file in a tool without saving it first.
> For selected text: hide email addresses, phone numbers, card numbers and keys. Turn on the language model of the tool to hide names too.
> For the page: take a screenshot and redact it.
>
> The toolbar icon opens a search over the 1,300 free tools of onthisdevice.com, such as merge PDF, compress PDF, video converters and calculators.
>
> How it works: the extension reads the file you clicked and gives it to the tool in a new tab, inside your browser. You can check it in the Network tab of the developer tools: no request carries your file. The tools keep working without a connection after you used them once.
>
> Access: the extension reads a page only after you click its menu or icon. Some sites do not let a page read their files. The extension then asks for access to that one site.
>
> Limits: files up to 40 MB. The first use of an AI tool, such as background removal, downloads its model from onthisdevice.com.
>
> Free, with no paid version and no ads. The source code is public under the MIT license.

Homepage: https://onthisdevice.com
Support address: contact@onthisdevice.com
Support site: https://github.com/zhom/onthisdevice-extension/issues
Privacy policy: https://onthisdevice.com/privacy
License: MIT
Mature content: no

Notes for the reviewer:

> No account is necessary. Open a page with images, for example https://en.wikipedia.org/wiki/Cat, right-click an image and choose "Compress this image". The code is not bundled or minified. `handoff.js` runs only on onthisdevice.com and passes the file to the page with window.postMessage. Host access to other sites is optional and requested for one site at a time, when that site refuses CORS requests from the page.

## Firefox Add-ons

Submit "On this site". Platform: Firefox (not Android). Tools that process the code: no. Categories: Photos, Music & Videos; Privacy & Security. License MIT. Privacy policy: the text of `PRIVACY.md`.

## Chrome Web Store (5 USD once, needs the owner)

Category: Tools. Single purpose:

> Open an image, file, text or screenshot from the current page in a tool of onthisdevice.com that runs in the browser.

- `activeTab`: read the image or file that the user clicked, or take the screenshot, in that tab after the click.
- `scripting`: run one packaged function in that tab, which downloads the clicked file.
- `contextMenus`: the menu items.
- Host `https://onthisdevice.com/*`: pass the file to the tool page and load the list of tools.
- Optional hosts: read a file from a site that refuses requests from the page. Requested for one site, after a click on "Allow and open the file".

Remote code: no. Data types: none.

## Microsoft Edge Add-ons (needs a street address and a phone number of the owner)

The Chromium package, the same texts, category Productivity.
