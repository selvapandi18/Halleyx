import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useExecution } from '../../hooks/useExecution';
import { Execution } from '../../types';

export default function AuditLogPage() {
  const { listExecutions } = useExecution();
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadExecutions();
  }, [statusFilter]);

  const loadExecutions = async () => {
    try {
      setLoading(true);
      const result = await listExecutions({
        status: statusFilter || undefined,
        limit: 100
      });
      setExecutions(result.executions);
    } catch (err) {
      setError('Failed to load audit log');
    } finally {
      setLoading(false);
    }
  };

  const toggleExpansion = (id: string) => {
    const newSet = new Set(expandedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedIds(newSet);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'canceled':
        return 'bg-gray-100 text-gray-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Audit Log</h1>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>}

      {/* Status Filter */}
      <div className="card p-4">
        <label className="label">Filter by Status</label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input max-w-xs"
        >
          <option value="">All</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="canceled">Canceled</option>
          <option value="in_progress">In Progress</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      {/* Executions List */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading...</div>
        ) : executions.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No executions found</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {executions.map((execution) => (
              <div key={execution.id}>
                <button
                  onClick={() => toggleExpansion(execution.id)}
                  className="w-full px-6 py-4 flex justify-between items-center hover:bg-gray-50"
                >
                  <div className="text-left">
                    <p className="font-medium">Execution {execution.id.slice(0, 8)}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(execution.created_at).toLocaleString()} • Triggered by: {execution.triggered_by || 'Unknown'}
                    </p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <span className={`text-xs font-semibold px-2 py-1 rounded ${getStatusColor(execution.status)}`}>
                      {execution.status}
                    </span>
                    {execution.ended_at && (
                      <span className="text-xs text-gray-500">
                        {Math.round((new Date(execution.ended_at).getTime() - new Date(execution.started_at!).getTime()) / 1000)}s
                      </span>
                    )}
                    {expandedIds.has(execution.id) ? (
                      <ChevronUp size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                  </div>
                </button>

                {expandedIds.has(execution.id) && (
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-600 mb-2">Execution Data:</p>
                      <pre className="text-xs bg-white p-2 rounded border border-gray-300 overflow-x-auto max-h-48">
                        {JSON.stringify(execution.data, null, 2)}
                      </pre>
                    </div>

                    {execution.logs.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-gray-600 mb-2">Steps ({execution.logs.length}):</p>
                        {execution.logs.map((log, idx) => (
                          <div key={idx} className="text-xs bg-white p-2 rounded border border-gray-300 mb-2">
                            <p className="font-medium mb-1">{log.stepName} ({log.stepType})</p>
                            <p className="text-gray-600">Status: {log.status} • Duration: {log.durationMs}ms</p>
                            {log.rules.length > 0 && (
                              <div className="mt-1 ml-2">
                                <p className="text-gray-600 mb-1">Rules:</p>
                                {log.rules.map((rule, rIdx) => (
                                  <div key={rIdx} className="text-gray-500 ml-2">
                                    {rule.result ? '✓' : '✗'} {rule.condition}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
