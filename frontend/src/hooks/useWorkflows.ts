import { useState, useCallback } from 'react';
import client from '../api/client';
import { Workflow, Step, Rule } from '../types';

export const useWorkflows = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listWorkflows = useCallback(async (options?: { search?: string; isActive?: boolean; skip?: number; limit?: number }) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (options?.search) params.append('search', options.search);
      if (options?.isActive !== undefined) params.append('is_active', options.isActive.toString());
      if (options?.skip) params.append('skip', options.skip.toString());
      if (options?.limit) params.append('limit', options.limit.toString());

      const response = await client.get<{ workflows: Workflow[]; total: number }>('/workflows?' + params.toString());
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to list workflows';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getWorkflow = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.get<Workflow & { steps?: Step[]; rules?: Record<string, Rule[]> }>(`/workflows/${id}`);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const createWorkflow = useCallback(async (data: { name: string; description?: string; input_schema?: any }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.post<Workflow>('/workflows', data);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateWorkflow = useCallback(async (id: string, data: Partial<Workflow>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.put<Workflow>(`/workflows/${id}`, data);
      return response.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteWorkflow = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await client.delete(`/workflows/${id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete workflow';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, listWorkflows, getWorkflow, createWorkflow, updateWorkflow, deleteWorkflow };
};
