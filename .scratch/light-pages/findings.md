# How light can a page of Vue and frappe-ui get?

Five invented pages, each written twice: `html/` (one self-contained file) and `vue/` (one `.vue` file). Everything here
was measured on one Mac unless it says "estimate".

**Short answer.** On a slow connection a frappe-ui page shows its text in 0.13–0.23 s if Sketch keeps a drawn picture of
it. HTML takes 0.09–0.14 s. Prepared pages (PR #98) are most of the way from today: 1.9–3.2 s goes to 0.7–1.4 s. For the
agent, one `.vue` file in one call costs less to write than one HTML file.

## 1. The reader

Median of 7. First open / opened again. Slow is 10 Mbit/s, 40 ms and a 4x slower computer. This is the page alone, without
Sketch's own page around it. `lab/measure.mjs`.

| Page | Kind | Fast, ms | Slow, ms | KB | Requests |
|---|---|---|---|---|---|
| Report | HTML | 21 / 21 | 112 / 115 | 4 / 4 | 1 / 1 |
| | frappe-ui today | 247 / 245 | 1868 / 1018 | 1214 / 7 | 25 / 1 |
| | frappe-ui prepared | 96 / 91 | 684 / 273 | 705 / 41 | 24 / 1 |
| Dashboard | HTML | 26 / 24 | 140 / 130 | 3 / 3 | 1 / 1 |
| | frappe-ui today | 416 / 441 | 3218 / 2108 | 1494 / 5 | 26 / 1 |
| | frappe-ui prepared | 201 / 171 | 1351 / 947 | 985 / 39 | 25 / 1 |
| Plan | HTML | 27 / 25 | 130 / 132 | 2 / 2 | 1 / 1 |
| | frappe-ui today | 514 / 516 | 2389 / 1571 | 1212 / 6 | 25 / 1 |
| | frappe-ui prepared | 114 / 128 | 765 / 372 | 703 / 39 | 24 / 1 |
| Slides | HTML | 23 / 23 | 93 / 93 | 2 / 2 | 1 / 1 |
| | frappe-ui today | 246 / 254 | 1909 / 1051 | 1260 / 5 | 26 / 1 |
| | frappe-ui prepared | 96 / 89 | 756 / 248 | 751 / 39 | 25 / 1 |
| Calculator | HTML | 24 / 26 | 123 / 120 | 2 / 2 | 1 / 1 |
| | frappe-ui today | 392 / 442 | 2323 / 1523 | 1212 / 5 | 25 / 1 |
| | frappe-ui prepared | 117 / 101 | 761 / 351 | 702 / 38 | 24 / 1 |

The dashboard's charts come later than its title: slow, first open, 3441 ms today and 1859 ms prepared. Other work ran on
the Mac at times (load 3.5 to 8). The kinds took turns, so compare inside a page, not between pages.

### The steps after prepared

Slow, first open. The range over the five pages.

| Step | Text on screen | Answers a click | KB | What it costs |
|---|---|---|---|---|
| Prepared (PR #98) | 684–1351 | the same | 702–985 | Built. Needs a merge and a recording at each commit |
| + ask for all scripts at once | 559–1063 | the same | the same | Small. A list of files in the page's head |
| + a stored picture of the page, shown first | **133–233** | 811–1734, up to 0.4 s later than prepared | 721–1006 | Medium. See below |
| One small bundle per page, in place of the shared files | 240–795 | the same | 347–619 | Large. A real build on the server at each commit, and a second way to run a page |
| Picture only, no Vue | 121–212 | never | 276–281 | Not a frappe-ui page any more: no tabs, fields or slides |
| Inter with Latin letters only | not measured | | 190 less | Small, but other scripts need a second file |

**Drawing on the server.** Rendering Vue inside Frappe needs Node and a second copy of frappe-ui there. The stored picture
gives the reader the same thing without that: the check service's browser already opens each page for its thumbnail, and
can keep the drawn HTML with only the styles it uses (18–21 KB).

What the picture step does and does not do (`lab/takeover.mjs`, every frame watched, light and dark, desktop and phone):

- When Vue takes over the text does not move. Before and after are the same pixels, 18 of 20 times.
- The other two are the dashboard on a phone: the picture holds charts drawn for a desktop width until Vue redraws them.
- Charts go empty for 0.1–0.2 s when they are redrawn.
- It shows the first screen only. A page that uses the time or chance would show an old one first.
- Until Vue is there (about a second on a slow line) a click or a typed number is lost. It matters for a calculator.
- To make it, the page's code must run. PR #98's recorder never runs it. The check service does already.
- It holds what the maker saw. It must be kept and served with the same right to open as the page.

### Through the real link

Sketch's page with the frame inside, from the click until the title is styled. `lab/link.mjs`.

| Page | Fast today | Fast prepared | Slow today | Slow prepared |
|---|---|---|---|---|
| Report | 588 / 405 | 244 / 161 | 2538 / 1426 | 1281 / 563 |
| Dashboard | 888 / 553 | 430 / 288 | 3068 / 1825 | 1784 / 879 |
| Plan | 606 / 512 | 278 / 177 | 3152 / 2159 | 1377 / 674 |
| Slides | 770 / 524 | 361 / 217 | 3170 / 1878 | 1362 / 642 |
| Calculator | 675 / 548 | 323 / 224 | 3438 / 2204 | 1363 / 712 |

- **Sketch's own page adds about 650 KB, 22 requests and about 0.6 s on the slow line.** An HTML file would pay it too. So
  behind the real link the picture step would land near 0.8 s and HTML near 0.7 s (estimate).
- **Inter comes down twice**, 258 KB for Sketch's page and 258 KB for the frame: 516 of 1360 KB. A Latin-only file (68 KB)
  in both places would save 380 KB.
- After the picture step, Sketch's own page is the slowest part. That is the next thing to work on, not the frame.

## 2. The agent

From "make me a report on X" to a working link.

| | Calls | Read first | Written for one page |
|---|---|---|---|
| Sketch today | 5–6 at least, about 10 if skills are read one by one | about 25,000 tokens (whole guide) | about 2,000, plus two setup files |
| One HTML file, published | about 3 | not counted | about 2,500 |
| One call (this spike) | 2: read the skill, make the page | about 1,800 | about 2,000 |

- Counted from the real texts, not watched on a live agent. Five HTML pages are 25,000 characters, five Vue pages 21,700:
  about 12,500 against 9,800 tokens. Vue is shorter because it carries no CSS.
- For scale: eight recorded runs that built full apps took 28–37 calls and 78,000–104,000 written tokens.
- The server answers the one call in 0.1–0.35 s. `check` takes 0.7–0.9 s more, picture included.

**The spike.** `create_page` (working name) takes `name`, `vue` and `prompt`. It saves, commits and returns the link. The
result is an ordinary Prototype, so sharing, comments, versions and editing work as they do now. Off unless the site
config holds `"one_call_pages": 1`. Six tests in `sketch/tests/test_create_page.py`.

It does not say if the page is broken. One mistake here was silent: a height class on the chart itself draws nothing and
the check still says ok. Only a look at the picture shows it.

## 3. What HTML can do and a frappe-ui page cannot

Tried in Sketch's real frame, in Chromium and WebKit, same answers. `probes/`.

| | In Sketch today | Matters for reports, plans, dashboards, slides? |
|---|---|---|
| Other libraries (d3, mermaid, three.js) | `import 'd3'` fails. From a CDN by address it works for readers, and fails in `check` and thumbnails, which block the outside | Mermaid does, for diagrams in plans. d3 rarely: frappe-ui has charts. three.js no |
| Own fonts | Yes, inside the file or from Google Fonts | Rarely. It leaves the design system |
| `<style>` blocks | Yes, scoped too | A little |
| Print | A button does nothing. The browser's print gives one cut-off page. The frame printed alone gives all 3 | **Yes**, for reports and plans |
| Download | Blocked | Some, for tables. Copy works |
| Full screen | Blocked | **Yes**, for slides |
| Remembered state | Gone after a reload. A choice kept in the address survives, and is shared with the link | A little. The address is enough |

## 4. Moving an old artifact

| Part | Work |
|---|---|
| Headings, text, lists, tables, quotes | Mechanical. The same HTML inside one `prose` block |
| Callouts, badges, buttons, fields | Nearly mechanical, one part for another |
| Charts | By hand. The numbers must be taken out of the drawing |
| Contents list, stat row, tabs, slides | By hand, small |
| Own colours, type and layout | Lost, on purpose |
| Data that lives in Claude, asking Claude, connectors | Lost. No such thing in Sketch |

**Did everything survive?** `lab/survived.mjs` opens the old and the new page, presses every button and arrow key, fills
every field the same way, and lists each sentence, number and result that is missing.

| Page | Sentences and labels | Different numbers | Field results | Missing at the end |
|---|---|---|---|---|
| Report | 121 | 47 | | none |
| Dashboard | 90 | 37 | | no number. 19 labels to read by eye: hidden texts, and "+18%" now an arrow and "18%" |
| Plan | 69 | 21 | | none |
| Slides | 40 | 18 | | none |
| Calculator | 45 | 31 | 9 | none |

- It found a real loss: the line chart's monthly values were only on hover. `show-data-labels` brought them back.
- Three planted mistakes (a changed number, a dropped sentence, a wrong formula) were all caught.
- It does not see order, a number beside the wrong label, or a chart that is wrong and carries the right labels. A person
  must still look at both pages side by side.

## 5. The skill, and what frappe-ui lacks for reading

`skill-draft/SKILL.md`: when to make a page, the one call, the parts for reading. 4.3 KB. Its examples compile and draw.

frappe-ui already has `prose prose-v3` and type up to 56 px. Sketch's own guide mentions neither: it stops at 20 px.

| Missing | Today | Worth making |
|---|---|---|
| Space between paragraphs in `prose-v3` | Paragraphs touch. The skill carries a workaround | Yes, a one-line fix |
| Contents list that follows the reader | Only inside the editor. The one written for the sample marks the wrong part at the top | Yes |
| Slides (frame, keys, count, full screen) | By hand each time, about 30 lines | Yes |
| Key numbers in a row | `NumberCard` is in the chart library, 283 KB | Yes, move it out |
| Print styles | None | Yes |
| Diagram from text | None | Decide with mermaid |
| Simple table with the header kept in view | Plain `table` in `prose` | Later |
| Comparison, timeline, figure with caption, coloured code | By hand | Later |

Seen on the way: Sketch's comment bar covers the last lines of a long page on a laptop screen.

## Decisions to make

| Decision | Recommendation |
|---|---|
| Drop the HTML page type? | Yes. frappe-ui can be close enough for reading, and cheaper to write |
| Turn on prepared pages? | Yes, first. Make the recording by itself at each commit |
| Then the stored picture, or a bundle per page? | The picture. It is faster for the reader and needs no second build |
| One-call page for agents? | Yes. Let the same call return the check and its picture |
| If that check finds an error, still commit? | No. Save the file, return the error, let the agent fix it |
| May a page ask the outside for anything? | No, only a short list of library hosts. Today there is no limit at all |
| Mermaid | Add it to the Runtime, loaded only when used. Not from a CDN |
| Print, download, full screen | Full screen and print first, from Sketch's own page. Download by asking the reader |
| Reading parts | Ask for them in frappe-ui. Do not build them in Sketch |

## Work that remains, by part

Small is under a day, medium is a few days, large is more than a week.

| Part | Size |
|---|---|
| Prepared pages: merge, record at commit, roll out | Medium |
| Ask for all scripts at once | Small |
| Inter, Latin first, in the frame and in Sketch's page | Small |
| Stored picture: make, keep, serve, throw away when old | Medium |
| Lighter page around the frame | Medium, not studied |
| One call for real: name, check in the reply, limits | Small |
| Skill: finish and test on live agents | Small |
| Outside requests: short list, both engines tested | Medium. WebRTC and new tabs are still open |
| Print and full screen | Small each |
| Reading parts in frappe-ui | Medium |
| Moving old pages: the compare tool as something people can run | Small. Each page is minutes for an agent and one look for a person |

## Not done

- No live agent was timed, and no phone or real slow network was used.
- `sketch/tests/test_versions.py` and `test_mcp_era.py` fail in 3 places on the commit this branch starts from: they expect 20 tools, there
  are 21. Left alone.
- The picture and bundle steps exist only in `lab/`. Nothing of them is in Sketch.
