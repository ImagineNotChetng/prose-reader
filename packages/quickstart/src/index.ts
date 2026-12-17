/**
 * Opens a book for a reader in one call. It covers a reader in a page that
 * opens an EPUB, a CBZ, a zip of images or a text file from a url or a
 * `File`. For a service worker, another format or streamer hooks, use
 * `@prose-reader/streamer` and `@prose-reader/archive-reader` directly.
 */
export { type OpenedBook, openBook } from "./openBook.ts"
