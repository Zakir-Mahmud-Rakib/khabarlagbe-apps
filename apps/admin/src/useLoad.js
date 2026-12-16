import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

// Fetches a path, refreshes every `every` ms, exposes pull-to-refresh state.
export default function useLoad(path, every = 0) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const load = useCallback(async () => {
    try {
      const d = await api.get(path);
      if (alive.current) { setData(d); setError(''); }
    } catch (e) {
      if (alive.current) setError(e.message);
    }
  }, [path]);
  useEffect(() => {
    alive.current = true;
    load();
    const t = every ? setInterval(load, every) : null;
    return () => { alive.current = false; if (t) clearInterval(t); };
  }, [load, every]);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  return { data, error, refreshing, refresh, reload: load };
}
