import { useCallback, useEffect, useState } from 'react';
import { useBlocker, useSearchParams } from 'react-router-dom';
import { useConfirm } from '../context/feedback.jsx';
import { api } from '../lib/api.js';

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * GET dengan pembatalan; data lama tetap tampil selama memuat ulang.
 * `settled` = data yang tampil benar-benar hasil dari parameter saat ini.
 */
export function useFetch(path, params) {
  const [state, setState] = useState({ path: null, key: null, data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(params ?? {});

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path, { params: JSON.parse(key), signal: controller.signal })
      .then((data) => setState({ path, key, data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ path, key, data: s.path === path ? s.data : null, error, loading: false }));
      });
    return () => controller.abort();
  }, [path, key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return {
    data: state.path === path ? state.data : null,
    error: state.error,
    loading: state.loading || (Boolean(path) && state.key !== key),
    settled: state.path === path && state.key === key && !state.error,
    reload,
  };
}

/** Filter/halaman disimpan di URL agar tombol "kembali" mempertahankan tampilan. */
export function useQueryState(prefix = '') {
  const [search, setSearch] = useSearchParams();
  const values = {};
  for (const [key, value] of search) {
    if (key.startsWith(prefix)) values[key.slice(prefix.length)] = value;
  }

  const update = useCallback(
    (changes) => {
      setSearch(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(changes)) {
            if (value === '' || value === undefined || value === null) next.delete(prefix + key);
            else next.set(prefix + key, value);
          }
          // Filter berubah -> kembali ke halaman 1.
          if (!('page' in changes)) next.delete(`${prefix}page`);
          return next;
        },
        { replace: true },
      );
    },
    [prefix, setSearch],
  );

  return [values, update];
}

/** Tahan penutupan tab dan perpindahan halaman selama `dirty.current` bernilai true. */
export function useUnsavedGuard(dirty) {
  const confirm = useConfirm();

  useEffect(() => {
    const warn = (event) => dirty.current && event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const blocker = useBlocker(
    useCallback(({ currentLocation, nextLocation }) => dirty.current && currentLocation.pathname !== nextLocation.pathname, [dirty]),
  );
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    confirm({ title: 'Buang perubahan?', message: 'Isian yang belum disimpan akan hilang.', confirmLabel: 'Buang', danger: true }).then((ok) =>
      ok ? blocker.proceed() : blocker.reset(),
    );
  }, [blocker, confirm]);
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · FM App` : 'FM App';
  }, [title]);
}
