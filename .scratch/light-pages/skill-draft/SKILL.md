---
name: page
description: Make a page somebody reads or looks at (a report, a plan, a comparison, a dashboard, slides, a small calculator) from one .vue file in one call. Use when the answer is better seen than read in chat, or when someone asks for a page, a report or a link to share. For an app with several screens, use the brief and prototype skills instead.
---

# One page, one call

[PRODUCT] turns one `.vue` file into a page with a link. No router, no
`App.vue`, no setup. This file is all you need to read.

## When to make a page

- **Yes:** a report, plan, comparison, dashboard, slides, or a small tool with
  a few fields. Anything somebody will open again, share, or scan by eye.
- **No:** a short answer, a snippet, a yes or no. Say it in chat.
- **Not this:** an app with screens to walk through. That is a prototype.

## The call

`create_page` with `name` (the title), `vue` (the whole file) and `prompt` (the
user's message, word for word). It is saved, committed and has a link when the
call returns. Give the user the link. Only they can open it until they ask you
to share it (`set_public`).

To change it: `edit_file` on the returned `page` path, then `commit`. Never
make a second page for a change.

## Write the file

- `<script setup>` and `<template>`. Data sits in plain constants.
- Colour, type and components come from frappe-ui. Never write hex colours or
  your own buttons. Both themes then work by themselves.
- Say the answer first. The title and the first lines hold the conclusion.
- Check every number against its source before you send it. Totals must add up.

## Long text

Put real HTML inside one `prose` block. It styles headings, lists, tables,
quotes, code and images.

```vue
<main class="mx-auto max-w-[770px] px-5 py-12">
  <h1 class="text-5xl-semibold text-ink-gray-9">Title</h1>
  <p class="mt-2 text-p-base text-ink-gray-5">Who, when, how long to read</p>
  <article class="prose prose-v3 mt-8 max-w-none [&_h2]:scroll-mt-8 [&_p+p]:mt-4">
    <h2 id="cost">Cost</h2>
    <p>...</p>
  </article>
</main>
```

- `prose` goes on a wrapper, never on the `ul` or `table` itself.
- `not-prose` on a component inside it.
- `[&_p+p]:mt-4` is needed: without it paragraphs touch.
- Contents list: plain links, `<a href="#cost">Cost</a>`. For more than about
  five sections, beside the text and `md:sticky`.
- Page titles `text-5xl-semibold` (26px), up to `text-12xl` (56px) for slides.

## Parts to use

| You need | Use |
|---|---|
| a point to act on | `Alert` with `title`, `description`, `theme` |
| a label or verdict | `Badge` |
| a few key numbers | your own `dl` grid. `NumberCard` brings the whole chart library |
| a table to read | a plain `table` in `prose`, `text-end tabular-nums` on numbers |
| a table to sort or select | `List` from `frappe-ui/list` |
| a chart | `BarChart`, `LineChart`, `DonutChart`... from `frappe-ui/charts` |
| views of one thing | `TabButtons`, or `Tabs` for sections |
| fields | `FormControl` with `label` and `type` |
| icons | `<span class="lucide-check size-4" aria-hidden="true" />` |

A chart needs a parent with a height, or nothing draws and nothing warns:
`<div class="h-80"><BarChart title="Repairs" :data="rows" x="cause" y="count" show-data-labels /></div>`.
Turn on `show-data-labels` when the exact values matter: they are on hover
otherwise, and lost in print.

## Slides

One `ref` for the slide, `v-if` per slide, `h-dvh` around it. Arrow keys through
`useEventListener` from `@vueuse/core`, two `Button`s and "2 / 7" below. One
idea per slide, large type.

## What a page cannot do

- Import packages by name (`d3`, `mermaid`, `three`). Draw small diagrams with
  SVG or flex boxes.
- Load anything from another site. Assume it is blocked, even if it works for
  you now.
- Download, print or go full screen from a button. Do not draw those buttons.
- Remember between visits. A choice that should survive in a shared link goes
  in the address: `router.replace({ query: { view: 'cost' } })`.
- Fetch live data. State the date of the numbers on the page.

## Before you say it is done

Open the link, or call `check` with a screenshot. Read the picture: is every
chart drawn, does a phone width fit, does anything overlap? Then give the link
and one line on what the page says.
