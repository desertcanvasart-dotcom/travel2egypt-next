/**
 * headerSafeHref: a redirect target must be valid in a Location header.
 * Run: tsx src/lib/__tests__/header-safe-href.test.ts
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import { headerSafeHref } from '../header-safe-href';

const raw = '/wiki/monuments/ファトナス島';
const safe = headerSafeHref(raw);

assert.equal(safe, '/wiki/monuments/%E3%83%95%E3%82%A1%E3%83%88%E3%83%8A%E3%82%B9%E5%B3%B6');
assert.equal(decodeURIComponent(safe), raw, 'decodes back to the same path');
assert.equal(headerSafeHref(safe), safe, 'already-encoded href is not encoded twice');
assert.equal(headerSafeHref('/guide/cairo/x?a=1&b=2#top'), '/guide/cairo/x?a=1&b=2#top', 'ASCII untouched');
assert.equal(headerSafeHref('/es/guía/año'), '/es/gu%C3%ADa/a%C3%B1o', 'accented Latin encoded too');

// The real failure: Node rejects the raw value and accepts the safe one.
assert.throws(() => http.validateHeaderValue('location', raw), { code: 'ERR_INVALID_CHAR' });
assert.doesNotThrow(() => http.validateHeaderValue('location', safe));

console.log('header-safe-href: all assertions passed');
