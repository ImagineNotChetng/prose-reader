---
title: "Getting started"
description: "Install @prose-reader/core and @prose-reader/quickstart, open an EPUB with openBook, and render it in your page with createReader() and mount()."
---

## Installation

<!-- npm-readme: @prose-reader/core install -->
```shell
npm install @prose-reader/core @prose-reader/quickstart @zip.js/zip.js rxjs
```

`@prose-reader/quickstart` opens a book file for the reader, and reads EPUB and CBZ files with `@zip.js/zip.js`. `rxjs` is a peer dependency of prose-reader and needs to be installed alongside, at 7.5.5 or any later 7.x (`^7.5.5`). 7.5.5 is the first rxjs whose `exports` include its type declarations, which TypeScript needs to resolve them with `bundler`, `node16` or `nodenext` module resolution.

Every `@prose-reader/*` package is published as an ES module only, and declares `node >=22.12` in its `engines` field. `import` and bundlers, Metro included, load the packages directly. On Node, `require()` needs the `require(esm)` support that landed unflagged in Node 22.12. TypeScript 5.0 or later resolves their types with `bundler` module resolution, and with `node16` or `nodenext` from an ES module file. A CommonJS file needs `nodenext` and TypeScript 5.8 or later.

## Create your reader & load your book { #create-your-reader-and-load-your-book }

The reader renders in a container of your page. This example uses a full screen container, but the container can have any size.

`index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <style>
      body,
      html,
      #app {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./index.ts"></script>
  </body>
</html>
```

`index.ts`

<!-- npm-readme: @prose-reader/core usage -->
```typescript
import { createReader } from "@prose-reader/core"
import { openBook } from "@prose-reader/quickstart"

const reader = createReader(await openBook("/books/accessible_epub_3.epub"))

reader.mount(document.getElementById("app")!)
```

You should now see the book in the page.

`openBook` fetches the book and returns its manifest and the `getResource` that serves its resources, the two options a reader needs to open a book. It also opens a `File` that the user picks, a CBZ, a zip of images and a text file. A reader is tied to one book: to open another one, call `reader.destroy()` and create a new reader.

[Quickstart](/quickstart) says what `openBook` opens, and when to move to a [streamer](/learn/streamer): a service worker, another format such as a RAR or a PDF, or a server.

Explore the next sections to add features such as navigation, gestures and annotations.
