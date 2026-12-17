---
title: "Quickstart"
description: "Open an EPUB, a CBZ, a zip of images or a text file for a reader in one call with openBook from @prose-reader/quickstart, from a url or a File, with no service worker."
sidebar:
  label: "About"
---

`@prose-reader/quickstart` opens a book for a reader in one call. Give
`openBook` a url or a `File`, and pass what it returns to `createReader`. It
covers the usual case: a reader in a page that opens an EPUB, a CBZ, a zip of
images or a text file.

## Installation

<!-- npm-readme: @prose-reader/quickstart install -->
```bash
npm install @prose-reader/quickstart @prose-reader/core @zip.js/zip.js rxjs
```

`@zip.js/zip.js` and `rxjs` are peer dependencies. `openBook` reads zip files
with zip.js, so your app writes no zip code.

## Opening a book

`openBook` returns the book's manifest and the `getResource` that serves its
resources: the two options that a reader needs to open a book.

<!-- npm-readme: @prose-reader/quickstart usage -->
```typescript
import { createReader } from "@prose-reader/core"
import { openBook } from "@prose-reader/quickstart"

const reader = createReader(await openBook("/books/moby-dick.epub"))

reader.mount(document.getElementById("app")!)
```

A `File` that the user picks opens the same way:

```typescript
const reader = createReader(await openBook(input.files[0]))
```

To set other options of the reader, spread the book into them:

```typescript
const reader = createReader({
  ...(await openBook("/books/moby-dick.epub")),
  pageTurnMode: "scrollable",
})
```

## What it opens

- An EPUB, a CBZ or a zip of images, read with zip.js.
- A text file: one typed `text/plain`, or named `.txt`.

A url is fetched once. The last segment of its path names the book, and a
`File` keeps its own name. The name gives the format of the book when its
type does not, such as `.cbz` for a comic.

For a file of another format, `openBook` rejects with an error that says what
to use instead. A failed fetch rejects too.

The page holds the whole file in memory for as long as the reader uses it.

## When to use the streamer

`openBook` runs a [`Streamer`](/learn/streamer) in the page, with no options.
Use the streamer and [`@prose-reader/archive-reader`](/archive-reader)
yourself when you need more:

- a [service worker](/learn/streamer/service-worker), which serves the book
  off the main thread and lets the reader load each document by its url;
- another format, such as a RAR or a PDF, with its `createArchiveFrom*`
  creator;
- [streamer hooks](/learn/streamer/hooks), such as the
  [comic hooks](/enhancers/cbz-and-comics-archives) that split double pages;
- a book that a server streams, or a [React Native](/learn/streamer/react-native) app.
