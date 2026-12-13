/**
 * installSingleLocationHeader: a redirect carries one Location header.
 * Run: tsx src/lib/__tests__/single-location-header.test.ts
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { installSingleLocationHeader } from '../single-location-header';

function rawLocations(path: string, port: number): Promise<string[]> {
  return new Promise((resolve, reject) => {
    http
      .get({ port, path }, (res) => {
        const out: string[] = [];
        for (let i = 0; i < res.rawHeaders.length; i += 2) {
          if (res.rawHeaders[i].toLowerCase() === 'location') out.push(res.rawHeaders[i + 1]);
        }
        res.resume();
        resolve(out);
      })
      .on('error', reject);
  });
}

async function main() {
  const server = http.createServer((req, res) => {
    res.statusCode = 308;
    if (req.url === '/same') {
      // What Next does on a cache MISS: set, then replay by appending.
      res.setHeader('location', '/es/wiki/monuments/isla-fatnas');
      res.appendHeader('location', '/es/wiki/monuments/isla-fatnas');
    } else if (req.url === '/append-only') {
      res.appendHeader('Location', '/a');
    } else if (req.url === '/different') {
      res.setHeader('location', '/a');
      res.appendHeader('location', '/b');
    } else if (req.url === '/other-header') {
      res.setHeader('location', '/a');
      res.appendHeader('vary', 'rsc');
      res.appendHeader('vary', 'rsc');
    }
    res.end();
  });
  await new Promise<void>((r) => server.listen(0, r));
  const port = (server.address() as AddressInfo).port;
  try {
    // Baseline: without the guard Node really sends two.
    assert.equal((await rawLocations('/same', port)).length, 2, 'baseline reproduces the duplicate');

    installSingleLocationHeader();
    installSingleLocationHeader(); // idempotent

    assert.deepEqual(await rawLocations('/same', port), ['/es/wiki/monuments/isla-fatnas']);
    assert.deepEqual(await rawLocations('/append-only', port), ['/a'], 'first append still works');
    assert.deepEqual(await rawLocations('/different', port), ['/a', '/b'], 'a different value is not swallowed');
    assert.deepEqual(await rawLocations('/other-header', port), ['/a'], 'other headers untouched');
    console.log('single-location-header: all assertions passed');
  } finally {
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
