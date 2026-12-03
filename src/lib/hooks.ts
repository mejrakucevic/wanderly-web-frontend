import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/** Loads `path` from the API and reloads it when the path changes or on `reload()`. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [version, setVersion] = useState(0);
  const loaded = useRef<string | null>(null);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    // Keep showing old data during a reload of the same path; clear it for a new one.
    if (loaded.current !== path) setData(null);
    setLoading(true);
    setError(null);
    api<T>(path, { signal: controller.signal })
      .then((result) => { setData(result); loaded.current = path; })
      .catch((cause: Error) => { if (cause.name !== 'AbortError') setError(cause); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, error, loading, reload, setData };
}

export type ApiState<T> = ReturnType<typeof useApi<T>>;
