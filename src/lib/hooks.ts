import { useCallback, useEffect, useState, type SetStateAction } from 'react';
import { api } from './api';

type Result<T> = { key: string | null; path: string | null; data: T | null; error: Error | null };

/**
 * Loads `path` from the API and reloads it when the path changes or on `reload()`.
 * While reloading the same path the old data stays on screen; a new path starts empty.
 */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result<T>>({ key: null, path: null, data: null, error: null });
  const key = path ? `${path}#${version}` : null;

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    const requestKey = `${path}#${version}`;
    api<T>(path, { signal: controller.signal })
      .then((data) => setResult({ key: requestKey, path, data, error: null }))
      .catch((cause: Error) => {
        if (cause.name !== 'AbortError') setResult((current) => ({ key: requestKey, path, data: current.path === path ? current.data : null, error: cause }));
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  /** Changes the loaded data locally, e.g. after saving something. */
  const setData = useCallback((action: SetStateAction<T | null>) => {
    setResult((current) => ({ ...current, data: typeof action === 'function' ? (action as (value: T | null) => T | null)(current.data) : action }));
  }, []);

  const samePath = result.path === path;
  return {
    data: samePath ? result.data : null,
    error: samePath && result.key === key ? result.error : null,
    loading: Boolean(key) && result.key !== key,
    reload,
    setData,
  };
}

export type ApiState<T> = ReturnType<typeof useApi<T>>;
