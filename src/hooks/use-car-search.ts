import { useEffect, useState } from 'react';

import type { SearchResponse } from '@/data/cars';

type State = {
  loading: boolean;
  data: SearchResponse | null;
  failed: boolean; // the search API itself could not be reached
};

// Asks our own server (/api/cars/search) for cars matching what was typed.
// Waits 300 ms after the last key press so we don't ask on every letter.
export function useCarSearch(query: string): State {
  const q = query.trim();
  const [state, setState] = useState<State>({ loading: false, data: null, failed: false });
  const active = q.length >= 2;

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true, failed: false }));
      try {
        const res = await fetch(`/api/cars/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: SearchResponse = await res.json();
        setState({ loading: false, data, failed: false });
      } catch {
        if (controller.signal.aborted) return;
        setState({ loading: false, data: null, failed: true });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, active]);

  // Ignore old results if the text changed or was cleared.
  if (!active) return { loading: false, data: null, failed: false };
  if (state.data && state.data.query !== q) return { ...state, data: null, loading: true };
  return state;
}
