import { useEffect, useState } from 'react';

import type { SearchResponse } from '@/data/cars';

type State = {
  loading: boolean;
  data: SearchResponse | null;
  // Set when our own search server could not be reached or answered badly.
  // Holds a short reason that is shown on screen to help find the problem.
  error: string | null;
};

// Answers already received, so typing the same thing again is instant.
const cache = new Map<string, SearchResponse>();

const TIMEOUT_MS = 25000; // the very first search can take a while (it loads lists)

// Asks our own server (/api/cars/search) for cars matching what was typed.
// Waits 120 ms after the last key press so we don't ask on every letter.
export function useCarSearch(query: string): State {
  const q = query.trim();
  const [state, setState] = useState<State>({ loading: false, data: null, error: null });
  const active = q.length >= 2;

  useEffect(() => {
    if (!active) return;
    if (cache.has(q.toLowerCase())) return; // already answered, shown straight from the cache below
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, TIMEOUT_MS);
      try {
        const res = await fetch(`/api/cars/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`the server answered HTTP ${res.status}`);
        const data: SearchResponse = await res.json();
        if (data.sources.every((s) => s.status === 'ok')) cache.set(q.toLowerCase(), data);
        setState({ loading: false, data, error: null });
      } catch (e) {
        if (controller.signal.aborted && !timedOut) return; // user kept typing
        const reason = timedOut
          ? `no answer after ${TIMEOUT_MS / 1000} seconds`
          : e instanceof Error
            ? e.message
            : 'unknown error';
        setState({ loading: false, data: null, error: reason });
      } finally {
        clearTimeout(timeout);
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, active]);

  const cached = cache.get(q.toLowerCase());
  if (active && cached) return { loading: false, data: cached, error: null };
  // Ignore old results if the text changed or was cleared.
  if (!active) return { loading: false, data: null, error: null };
  if (state.data && state.data.query !== q) return { ...state, data: null, loading: true };
  return state;
}
