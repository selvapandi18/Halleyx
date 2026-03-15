import { useState, useCallback } from 'react';
import client from '../api/client';
import { Execution } from '../types';

export const useExecution = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getExecution = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.get<Execution>(`/executions/${id}`);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get execution';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const listExecutions = useCallback(async (options?: { workflowId?: string; status?: string; skip?: number; limit?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (options?.workflowId) params.append('workflow_id', options.workflowId);
      if (options?.status) params.append('status', options.status);
      if (options?.skip) params.append('skip', options.skip.toString());
      if (options?.limit) params.append('limit', options.limit.toString());

      const response = await client.get<{ executions: Execution[]; total: number }>('/executions?' + params.toString());
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to list executions';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const startExecution = useCallback(async (workflowId: string, data: Record<string, any>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.post<Execution>(`/workflows/${workflowId}/execute`, { data });
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start execution';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelExecution = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.post<Execution>(`/executions/${id}/cancel`);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to cancel execution';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const retryExecution = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.post<Execution>(`/executions/${id}/retry`);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to retry execution';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getExecution,
    listExecutions,
    startExecution,
    cancelExecution,
    retryExecution
  };
};
