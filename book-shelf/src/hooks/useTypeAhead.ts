"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";

export interface TypeAheadState<T> {
  results: T[];
  loading: boolean;
  searched: boolean;
  failed: boolean;
}

export function useTypeAhead<T>(
  path: string,
  query: string,
  enabled: boolean,
  debounceMs = 300,
): TypeAheadState<T> {
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults([]);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSearched(false);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await fetchApi<T[]>(
          `${path}?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setResults(Array.isArray(data) ? data : []);
        setFailed(false);
      } catch (err: unknown) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          (err as { name: string }).name === "AbortError"
        ) {
          return;
        }
        if (controller.signal.aborted) return;
        setResults([]);
        setFailed(true);
      }
      setSearched(true);
      setLoading(false);
    }, debounceMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, query, enabled, debounceMs]);

  return { results, loading, searched, failed };
}
