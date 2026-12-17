---
title: "Streamer in your web app"
description: "Run a Streamer in your page and pass its getResource to the reader, with no server or service worker. openBook of @prose-reader/quickstart does it in one call."
sidebar:
  label: "Web (dom)"
---

A `Streamer` can run in the page that shows the reader. The page holds the
book's file, and the reader gets each resource from the streamer through
`getResource`, with no server and no service worker.

For an EPUB, a CBZ, a zip of images or a text file,
[`openBook`](/quickstart) of `@prose-reader/quickstart` sets this up in one
call. Run the streamer yourself when you need more, such as
[hooks](/learn/streamer/hooks) or another format:

```typescript
import { createArchiveFromZipJs } from "@prose-reader/archive-reader/archives/createArchiveFromZipJs"
import { createReader } from "@prose-reader/core"
import { Streamer } from "@prose-reader/streamer"
import { BlobReader, ZipReader } from "@zip.js/zip.js"

const bookFile = await (await fetch("/books/moby-dick.epub")).blob()

const streamer = new Streamer({
  getArchive: async () =>
    createArchiveFromZipJs(new ZipReader(new BlobReader(bookFile)), {
      name: "moby-dick.epub",
    }),
})

const manifest = await (await streamer.fetchManifest()).json()

const reader = createReader({
  manifest,
  getResource: (item) => streamer.fetchResource({ resourcePath: item.href }),
})

reader.mount(document.getElementById("app")!)
```

The streamer closes the archive once the reader has not used it for
`cleanArchiveAfter`, 5 minutes by default, and opens it again from the file
when the reader needs it. A [service worker](/learn/streamer/service-worker)
serves the book off the page's main thread instead.
