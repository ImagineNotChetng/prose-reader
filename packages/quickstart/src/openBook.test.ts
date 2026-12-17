import {
  BlobWriter,
  TextReader,
  Uint8ArrayReader,
  ZipWriter,
} from "@zip.js/zip.js"
import { afterEach, describe, expect, it, vi } from "vitest"
import { openBook } from "./openBook.ts"

const firstPageBytes = new Uint8Array([1, 2, 3])

const createComicFile = async () => {
  const zipWriter = new ZipWriter(new BlobWriter(`application/zip`))

  await zipWriter.add(`page-1.png`, new Uint8ArrayReader(firstPageBytes))
  await zipWriter.add(`page-2.png`, new Uint8ArrayReader(new Uint8Array([4])))

  return zipWriter.close()
}

const createEpubFile = async () => {
  const zipWriter = new ZipWriter(new BlobWriter(`application/epub+zip`))

  await zipWriter.add(`mimetype`, new TextReader(`application/epub+zip`))
  await zipWriter.add(
    `META-INF/container.xml`,
    new TextReader(`<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`),
  )
  await zipWriter.add(
    `OEBPS/content.opf`,
    new TextReader(`<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="id">quickstart-test</dc:identifier>
    <dc:title>Quickstart</dc:title>
  </metadata>
  <manifest>
    <item id="chapter" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="chapter"/>
  </spine>
</package>`),
  )
  await zipWriter.add(
    `OEBPS/chapter.xhtml`,
    new TextReader(
      `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Chapter</p></body></html>`,
    ),
  )

  return zipWriter.close()
}

describe(`openBook`, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it(`opens a zip from a File and serves its resources`, async () => {
    const comicFile = new File([await createComicFile()], `comic.cbz`)

    const { manifest, getResource } = await openBook(comicFile)

    expect(manifest.filename).toBe(`comic.cbz`)
    expect(manifest.spineItems.map((item) => item.containerUri)).toEqual([
      `page-1.png`,
      `page-2.png`,
    ])

    const [firstPage] = manifest.items

    if (!firstPage) throw new Error(`The manifest has no item.`)

    const firstPageResponse = await getResource(firstPage)

    expect(new Uint8Array(await firstPageResponse.arrayBuffer())).toEqual(
      firstPageBytes,
    )
  })

  it(`fetches a url and names the book after the last segment of its path`, async () => {
    const epubFile = await createEpubFile()
    const fetchSpy = vi
      .spyOn(globalThis, `fetch`)
      .mockResolvedValue(new Response(epubFile))

    const { manifest, getResource } = await openBook(
      `https://example.com/books/My%20book.epub?version=2`,
    )

    expect(fetchSpy).toHaveBeenCalledWith(
      `https://example.com/books/My%20book.epub?version=2`,
    )
    expect(manifest.filename).toBe(`My book.epub`)
    expect(manifest.title).toBe(`Quickstart`)

    const [chapter] = manifest.spineItems

    if (!chapter) throw new Error(`The manifest has no spine item.`)

    expect(await (await getResource(chapter)).text()).toContain(`Chapter`)
  })

  it(`opens a text file`, async () => {
    const { manifest, getResource } = await openBook(
      new File([`Once upon a time`], `story.txt`),
    )
    const [text] = manifest.spineItems

    if (!text) throw new Error(`The manifest has no spine item.`)

    expect(manifest.filename).toBe(`story.txt`)
    expect(manifest.spineItems).toHaveLength(1)
    expect(await (await getResource(text)).text()).toBe(`Once upon a time`)
  })

  it(`rejects a file that it cannot read, and names what to use instead`, async () => {
    const pdfFile = new File([`%PDF-1.7`], `book.pdf`, {
      type: `application/pdf`,
    })

    await expect(openBook(pdfFile)).rejects.toThrow(
      /could not read book\.pdf.*createArchiveFrom\*/,
    )
  })

  it(`rejects when the server does not serve the book`, async () => {
    vi.spyOn(globalThis, `fetch`).mockResolvedValue(
      new Response(null, { status: 404 }),
    )

    await expect(openBook(`/books/missing.epub`)).rejects.toThrow(
      `openBook could not fetch /books/missing.epub: the server answered 404.`,
    )
  })
})
