/**
 * Make a redirect target safe for the HTTP `Location` header.
 *
 * Node refuses a header value with characters outside Latin-1
 * (ERR_INVALID_CHAR), so a redirect to a raw Japanese path such as
 * `/wiki/monuments/ファトナス島` crashed the request with a 500 instead of
 * redirecting (GSC, 2026-12-13). Percent-encode every non-ASCII run and
 * leave the rest untouched, so an already-encoded href is not encoded twice.
 */
export function headerSafeHref(href: string): string {
  return href.replace(/[^\u0000-\u007f]+/g, (run) => encodeURIComponent(run));
}
