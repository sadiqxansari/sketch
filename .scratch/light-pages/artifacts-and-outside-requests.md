# What a Claude artifact is, and what a page may ask the outside for

Kept from the first direction (an HTML page type, now dropped). It still holds for any page.

## What an artifact contains

From the public docs: code.claude.com/docs/en/artifacts and three support.claude.com articles.

- One HTML page with its own CSS, JavaScript, data and images, or a few files that point at each other. At most 23 MiB
  as shown.
- Its content policy allows Google Fonts and scripts from six library hosts (cdnjs, unpkg, some jsDelivr paths,
  Tailwind, jQuery, Plotly). Outside pictures, `fetch`, XHR and WebSocket are blocked.
- `alert`, `confirm`, `prompt`, print and downloads started by the page are blocked. A download needs a declared
  capability.
- `claude.use(...)` gives saved data (100 MB), asking Claude, connectors, downloads, comments and more. Outside Claude
  none of it exists. A page that calls it without checking stops.
- Slides, documents, dashboards and sheets can come from templates with their own exports.

## Eight invented artifacts in Sketch's frame

The samples are in `../html-pages/samples/`. The frame has an origin of its own (`sandbox` without `allow-same-origin`), as it must.

| Kind | As it is today | What it would need |
|---|---|---|
| Report | Runs. An outside link replaces the page with an error | Links open in a new tab |
| Dashboard, chart library from a CDN | Runs | The library host allowed |
| Tool that remembers (`localStorage`) | Stops: SecurityError | A stand-in for storage, for one visit |
| Several files | Pictures and CSS yes. Scripts and `fetch` no | A door that serves the files with CORS |
| Slides | Runs. Full screen refused | `allow="fullscreen"` on the frame |
| Reads and writes Claude data | Stops: `window.claude` is undefined | Cannot run. A stand-in only makes it stop politely |
| React, Tailwind and Babel from CDNs | Runs | The library hosts allowed |
| Diagram library, copy and download | Runs. Copy yes, download refused | `allow-downloads` in the sandbox |

Same answers in Chromium and WebKit.

## Outside requests

- **Today a Prototype may ask any host for anything.** Its page sends `sandbox` and `frame-ancestors` and no rule about
  requests. So a page can load a library from a CDN, and it can also send what it holds to anyone.
- **Block everything:** pages that carry all they need are fine. Every page that takes a library from a CDN breaks.
- **Allow the library hosts only** (what Claude does): all eight open. 13 ways of sending data out were tried from
  inside the page; `fetch`, beacon, picture, WebSocket, script, stylesheet, prefetch, frame, form, Sketch's own API,
  cookies, the page around it and moving the frame itself were all stopped.
- **What is left:** a new tab. `window.open` and a clicked link can carry data in their address. WebRTC was not tested.
  A library host that serves anything anyone publishes (unpkg, jsDelivr) is a way in for code, not a way out for data.
