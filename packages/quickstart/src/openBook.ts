import {
  type Archive,
  createArchiveFromText,
} from "@prose-reader/archive-reader"
import { createArchiveFromZipJs } from "@prose-reader/archive-reader/archives/createArchiveFromZipJs"
import {
  detectMimeTypeFromName,
  getUriBasename,
  type Manifest,
} from "@prose-reader/shared"
import { Streamer } from "@prose-reader/streamer"
import { BlobReader, ZipReader } from "@zip.js/zip.js"

/**
 * A book opened in the page: its manifest, and the `getResource` that serves
 * each item of it. Pass it to `createReader` as it is, or spread it into the
 * reader's options.
 */
export type OpenedBook = {
  manifest: Manifest
  /**
   * Serves an item of the manifest from the book's file. A resource that the
   * book cannot serve is a `500` response.
   */
  getResource: (item: Manifest["items"][number]) => Promise<Response>
}

type BookFile = {
  file: Blob
  /** The name of the file, which tells its format when its type does not. */
  name: string | undefined
}

/**
 * The last segment of a url's path, decoded: the name that a server gives the
 * file it serves there.
 */
const getServedFileName = (url: string) => {
  const fileName = getUriBasename(url.split(/[?#]/)[0] ?? url)

  try {
    return decodeURIComponent(fileName) || undefined
  } catch {
    return fileName || undefined
  }
}

const fetchBookFile = async (url: string | URL): Promise<BookFile> => {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(
      `openBook could not fetch ${url}: the server answered ${response.status}.`,
    )
  }

  return {
    file: await response.blob(),
    // a redirect gives the file the name of the url it ends on
    name: getServedFileName(response.url || String(url)),
  }
}

const isTextBookFile = ({ file, name }: BookFile) =>
  file.type.startsWith(`text/plain`) ||
  (name !== undefined && detectMimeTypeFromName(name) === `text/plain`)

const openBookArchive = async (bookFile: BookFile): Promise<Archive> => {
  if (isTextBookFile(bookFile)) {
    return createArchiveFromText(bookFile.file, {
      name: bookFile.name,
      mimeType: bookFile.file.type || undefined,
    })
  }

  try {
    return await createArchiveFromZipJs(
      new ZipReader(new BlobReader(bookFile.file)),
      { name: bookFile.name, encodingFormat: bookFile.file.type || undefined },
    )
  } catch (error) {
    throw new Error(
      `openBook could not read ${bookFile.name ?? `the book`}. It reads EPUB, CBZ, zip and text files. To open another format, such as a RAR or a PDF, create its archive with a createArchiveFrom* creator and serve it with a Streamer: https://doc.prose-reader.com/learn/streamer`,
      { cause: error },
    )
  }
}

/**
 * Opens a book for a reader in this page, with no server and no service
 * worker: the page holds the book's file, and a `Streamer` in the page
 * generates the manifest and serves the resources from it.
 *
 * It reads an EPUB, a CBZ or a zip of images with zip.js, and a text file:
 * one typed `text/plain` or named `.txt`. A url is fetched, and the last
 * segment of its path names the book. A `File` keeps its own name.
 */
export const openBook = async (
  book: string | URL | Blob,
): Promise<OpenedBook> => {
  const bookFile =
    book instanceof Blob
      ? { file: book, name: book instanceof File ? book.name : undefined }
      : await fetchBookFile(book)
  const archive = await openBookArchive(bookFile)
  const streamer = new Streamer({
    getArchive: async () => archive,
    // the archive reads each entry from the file that the page keeps, so
    // closing it would free almost nothing
    cleanArchiveAfter: Infinity,
  })
  const manifestResponse = await streamer.fetchManifest()

  if (!manifestResponse.ok) {
    throw new Error(
      `openBook could not generate the manifest of ${bookFile.name ?? `the book`}: ${await manifestResponse.text()}`,
    )
  }

  return {
    manifest: await manifestResponse.json(),
    getResource: (item) => streamer.fetchResource({ resourcePath: item.href }),
  }
}
