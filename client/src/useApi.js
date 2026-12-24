import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export function useApi(path) {
  const [state, setState] = useState({ path, data: null, error: null });
  const load = useCallback(async () => {
    if (!path) return;
    try { const data = await api(path); setState({ path, data, error: null }); }
    catch (error) { setState({ path, data: null, error }); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  // Never show the previous page's data under a new address.
  return state.path === path ? { ...state, load } : { data: null, error: null, load };
}
