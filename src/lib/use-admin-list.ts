'use client';
import { useEffect, useState } from 'react';

export function useAdminList<T>(url: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ key: string; data: T } | null>(null);
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const key = `${url}&attempt=${attempt}`;
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(url, { signal: controller.signal }).then(async (response) => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.error || 'Could not load this list.');
        if (!controller.signal.aborted) { setResult({ key, data }); setFailure(null); }
      }).catch((error) => { if (!controller.signal.aborted) setFailure({ key, message: error.message }); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [url, key]);
  const error = failure?.key === key ? failure.message : '';
  return { data: result?.data, isLoading: result?.key !== key && !error, error, refresh: () => setAttempt((value) => value + 1) };
}
