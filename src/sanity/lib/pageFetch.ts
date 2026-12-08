/**
 * Sanity reads that one page makes twice: `generateMetadata` and the page body
 * ask for the same document. React `cache` keeps the answer for that one render,
 * so it is never old. Reads shared BETWEEN pages belong in `sharedFetch`.
 */
import { cache } from 'react';

import { client } from './client';

// `cache` compares arguments by identity, so the params travel as text.
const once = cache((query: string, params: string): Promise<unknown> => client.fetch(query, JSON.parse(params)));

// `any` by default, like `client.fetch`: these queries are untyped.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function pageFetch<T = any>(query: string, params: Record<string, unknown>): Promise<T> {
  return once(query, JSON.stringify(params)) as Promise<T>;
}
