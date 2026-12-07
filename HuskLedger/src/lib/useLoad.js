import { useCallback, useEffect, useEffectEvent, useState } from "react";

/**
 * Runs `load()` whenever `key` changes (or `reload()` is called) and returns
 * { data, error, loading, reload }. `loading` is derived from the key, so no
 * state is set synchronously inside the effect.
 */
export function useLoad(key, load) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const fullKey = `${key}#${version}`;
  const runLoad = useEffectEvent(load);

  useEffect(() => {
    let cancelled = false;
    runLoad().then(
      (data) => !cancelled && setResult({ key: fullKey, data, error: null }),
      (error) => !cancelled && setResult({ key: fullKey, data: null, error }),
    );
    return () => {
      cancelled = true;
    };
  }, [fullKey]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = result.key === fullKey;
  return {
    data: current ? result.data : null,
    error: current ? result.error : null,
    loading: !current,
    reload,
  };
}
