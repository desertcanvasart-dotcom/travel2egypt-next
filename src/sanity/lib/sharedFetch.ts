/**
 * Sanity reads that every page needs and that are the same on every page of a
 * language (site settings, menu prices, journeys, the default share image).
 *
 * `@sanity/client` is a serverExternalPackage, so Next's fetch cache never sees
 * its reads, and React `cache` only lasts one render. Each of the ~4,000 pages
 * therefore asked Sanity the same questions again on every build and every
 * refresh: about half of 11.6M CDN requests in Nov 2026 (plan quota 1M).
 *
 * One answer is kept per server process for TTL_MS. Concurrent callers share
 * one request. If Sanity fails after a first success, the last good answer is
 * used; a failure with nothing stored throws, as a plain fetch would.
 *
 * The store sits on globalThis because Next bundles pages and route handlers
 * separately: the publish webhook must empty the same store the pages read.
 */
import { client } from './client';

const TTL_MS = 60 * 60 * 1000;
/** After a failed refresh, wait this long before asking again. */
const RETRY_MS = 60 * 1000;

interface Entry {
  value?: unknown;
  has: boolean;
  freshUntil: number;
  pending?: Promise<unknown>;
}

const KEY = Symbol.for('t2e.sanity.sharedFetch');
const store = ((globalThis as Record<symbol, unknown>)[KEY] ??= new Map()) as Map<string, Entry>;

export async function sharedFetch<T>(query: string, params: Record<string, unknown> = {}): Promise<T> {
  const key = `${query}\u0000${JSON.stringify(params)}`;
  let entry = store.get(key);
  if (!entry) store.set(key, (entry = { has: false, freshUntil: 0 }));
  if (entry.has && Date.now() < entry.freshUntil) return entry.value as T;
  if (!entry.pending) {
    const e = entry;
    e.pending = client
      .fetch(query, params)
      .then((value: unknown) => {
        e.value = value;
        e.has = true;
        e.freshUntil = Date.now() + TTL_MS;
        return value;
      })
      .catch((err: unknown) => {
        if (!e.has) throw err;
        console.error('[sharedFetch] refresh failed, keeping the last answer:', err);
        e.freshUntil = Date.now() + RETRY_MS;
        return e.value;
      })
      .finally(() => {
        e.pending = undefined;
      });
  }
  return entry.pending as Promise<T>;
}

/** Ask Sanity again on the next read (publish webhook). The last answers stay as
 *  the fallback; a read already under way may hold old content, so it is dropped. */
export function expireSharedFetch(): void {
  for (const [key, e] of store) store.set(key, { value: e.value, has: e.has, freshUntil: 0 });
}
