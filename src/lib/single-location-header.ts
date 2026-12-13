/**
 * Keep a redirect response to ONE `Location` header.
 *
 * Next 15.5 (checked 15.5.18 and 15.5.29) sends it twice the first time a
 * page-level redirect is rendered (x-nextjs-cache: MISS): the render sets
 * `location` on the response, then the page handler replays the freshly cached
 * headers with `res.appendHeader`, which adds the same value again. Cached
 * replies (HIT) carry one. Found 2026-12-13; reproduced on a production build
 * of the code before that day's redirect fix.
 *
 * The guard makes `appendHeader('location', v)` a no-op when the response
 * already holds exactly `v`. A different value still goes through unchanged.
 * Node-only: import it behind the NEXT_RUNTIME === 'nodejs' guard.
 */
import { ServerResponse } from 'node:http';

const INSTALLED = Symbol.for('t2e.singleLocationHeader');

type Append = ServerResponse['appendHeader'];

export function installSingleLocationHeader(): void {
  const proto = ServerResponse.prototype as ServerResponse & { [INSTALLED]?: true };
  if (proto[INSTALLED] || typeof proto.appendHeader !== 'function') return;
  const original: Append = proto.appendHeader;
  proto.appendHeader = function (this: ServerResponse, name, value) {
    if (typeof name === 'string' && name.toLowerCase() === 'location') {
      const current = this.getHeader('location');
      const held = Array.isArray(current) ? current : current === undefined ? [] : [String(current)];
      const incoming = Array.isArray(value) ? value : [value];
      if (held.length > 0 && incoming.every((v) => held.includes(v))) return this;
    }
    return original.call(this, name, value);
  } as Append;
  proto[INSTALLED] = true;
}
