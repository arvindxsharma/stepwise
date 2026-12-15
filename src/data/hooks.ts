import { useEffect, useState } from 'react';
import { repo } from './index';
import type { ID } from './types';

/**
 * Runs a repository query and re-runs it after any write. Storage-agnostic:
 * a SQLite-backed repository only has to call its listeners after writes.
 */
export function useRepoQuery<T>(query: () => Promise<T>, deps: readonly unknown[]): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const run = () => query().then((v) => alive && setValue(() => v));
    run();
    const off = repo.subscribe(run);
    return () => {
      alive = false;
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

const urlCache = new Map<ID, string>();

/** Object URL for a stored Blob. Media rows never change, so URLs are cached for the page's life. */
export function useMediaUrl(id: ID | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(() => (id ? urlCache.get(id) ?? null : null));
  useEffect(() => {
    let alive = true;
    if (!id) {
      setUrl(null);
      return;
    }
    const cached = urlCache.get(id);
    if (cached) {
      setUrl(cached);
      return;
    }
    repo.getMedia(id).then((m) => {
      if (!m || !alive) return;
      const u = URL.createObjectURL(m.blob);
      urlCache.set(id, u);
      setUrl(u);
    });
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}
