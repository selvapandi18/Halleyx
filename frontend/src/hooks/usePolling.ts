import { useEffect, useState } from 'react';

export const usePolling = <T,>(
  fetchFn: () => Promise<T>,
  interval: number = 2000,
  shouldPoll: boolean = true
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shouldPoll) return;

    let intervalId: NodeJS.Timeout;

    const poll = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchFn();
        setData(result);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Polling error';
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    poll();

    // Set up polling
    intervalId = setInterval(poll, interval);

    return () => clearInterval(intervalId);
  }, [fetchFn, interval, shouldPoll]);

  return { data, loading, error };
};
