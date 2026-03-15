import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, Play, RotateCcw, X } from 'lucide-react';
import { useWorkflows } from '../../hooks/useWorkflows';
import { useExecution } from '../../hooks/useExecution';
import { usePolling } from '../../hooks/usePolling';
import { Workflow, Execution, InputSchemaField } from '../../types';

export default function WorkflowExecutePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getWorkflow } = useWorkflows();
  const { startExecution, getExecution, cancelExecution, retryExecution } = useExecution();

  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [execution, setExecution] = useState<Execution | null>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

  const { data: pollingExecution } = usePolling(
    () => execution ? getExecution(execution.id) : Promise.reject('No execution'),
    2000,
    !!execution && !['completed', 'failed', 'canceled'].includes(execution.status)
  );

  useEffect(() => {
    if (pollingExecution) {
      setExecution(pollingExecution);
    }
  }, [pollingExecution]);

  useEffect(() => {
    loadWorkflow();
  }, [id]);

  const loadWorkflow = async () => {
    try {
      const data = await getWorkflow(id!);
      setWorkflow(data);
      // Initialize form data with empty values
      const initial: Record<string, any> = {};
      (data as any).input_schema?.fields?.forEach((field: InputSchemaField) => {
        initial[field.name] = '';
      });
      setFormData(initial);
    } catch (err) {
      setError('Failed to load workflow');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (fieldName: string, value: any) => {
    setFormData({ ...formData, [fieldName]: value });
  };

  const handleExecute = async () => {
    if (!workflow) return;

    setExecuting(true);
    setError('');
    try {
      const exec = await startExecution(workflow.id, formData);
      setExecution(exec);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start execution');
    } finally {
      setExecuting(false);
    }
  };

  const handleCancel = async () => {
    if (!execution) return;
    try {
      const updated = await cancelExecution(execution.id);
      setExecution(updated);
    } catch (err) {
      setError('Failed to cancel execution');
    }
  };

  const handleRetry = async () => {
    if (!execution) return;
    try {
      const updated = await retryExecution(execution.id);
      setExecution(updated);
    } catch (err) {
      setError('Failed to retry execution');
    }
  };

  const toggleLogExpansion = (index: number) => {
    const newSet = new Set(expandedLogs);
    if (newSet.has(index)) {
      newSet.delete(index);
    } else {
      newSet.add(index);
    }
    setExpandedLogs(newSet);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  if (!workflow) {
    return <div className="text-center py-8 text-red-600">Workflow not found</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{workflow.name}</h1>
          <p className="text-gray-600">{workflow.description}</p>
        </div>
        <button
          onClick={() => navigate('/')}
          className="text-gray-600 hover:text-gray-800"
        >
          ← Back
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>}

      {!execution ? (
        // Input Form
        <div className="card p-6 space-y-6">
          <h2 className="text-xl font-bold">Workflow Input</h2>

          {workflow.input_schema.fields.length === 0 ? (
            <p className="text-gray-500">No input fields required</p>
          ) : (
            <div className="space-y-4">
              {workflow.input_schema.fields.map((field) => (
                <div key={field.name}>
                  <label className="label">
                    {field.name}
                    {field.required && <span className="text-red-600">*</span>}
                  </label>

                  {field.allowedValues ? (
                    <select
                      value={formData[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      className="input"
                      required={field.required}
                    >
                      <option value="">-- Select --</option>
                      {field.allowedValues.map((val) => (
                        <option key={val} value={val}>{val}</option>
                      ))}
                    </select>
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      value={formData[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, parseFloat(e.target.value) || '')}
                      className="input"
                      required={field.required}
                    />
                  ) : field.type === 'boolean' ? (
                    <input
                      type="checkbox"
                      checked={formData[field.name] || false}
                      onChange={(e) => handleInputChange(field.name, e.target.checked)}
                      className="w-4 h-4"
                    />
                  ) : field.type === 'date' ? (
                    <input
                      type="date"
                      value={formData[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      className="input"
                      required={field.required}
                    />
                  ) : (
                    <input
                      type="text"
                      value={formData[field.name] || ''}
                      onChange={(e) => handleInputChange(field.name, e.target.value)}
                      className="input"
                      required={field.required}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleExecute}
            disabled={executing}
            className="btn-primary flex items-center space-x-2"
          >
            <Play size={18} />
            <span>{executing ? 'Executing...' : 'Execute Workflow'}</span>
          </button>
        </div>
      ) : (
        // Execution Tracker
        <div className="space-y-6">
          <div className="card p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-xl font-bold mb-2">Execution Progress</h2>
                <p className="text-gray-600">ID: {execution.id}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                  execution.status === 'completed' ? 'bg-green-100 text-green-800' :
                  execution.status === 'failed' ? 'bg-red-100 text-red-800' :
                  execution.status === 'canceled' ? 'bg-gray-100 text-gray-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {execution.status.toUpperCase()}
                </span>
              </div>
            </div>

            {execution.current_step_id && (
              <div className="bg-blue-50 p-3 rounded-lg mb-4">
                <p className="text-sm text-blue-800">
                  <strong>Current Step: </strong>Processing step...
                </p>
              </div>
            )}

            <div className="space-x-2">
              {['in_progress', 'pending'].includes(execution.status) && (
                <button
                  onClick={handleCancel}
                  className="btn-danger flex items-center space-x-1 inline-flex"
                >
                  <X size={18} />
                  <span>Cancel</span>
                </button>
              )}
              {execution.status === 'failed' && (
                <button
                  onClick={handleRetry}
                  className="btn-primary flex items-center space-x-1 inline-flex"
                >
                  <RotateCcw size={18} />
                  <span>Retry</span>
                </button>
              )}
            </div>
          </div>

          {/* Execution Logs */}
          <div className="card p-6 space-y-4">
            <h3 className="text-lg font-bold">Execution Logs</h3>

            {execution.logs.length === 0 ? (
              <p className="text-gray-500">No logs yet</p>
            ) : (
              <div className="space-y-2">
                {execution.logs.map((log, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-lg">
                    <button
                      onClick={() => toggleLogExpansion(idx)}
                      className="w-full px-4 py-3 flex justify-between items-center hover:bg-gray-50"
                    >
                      <div className="text-left">
                        <p className="font-medium">{log.stepName}</p>
                        <p className="text-xs text-gray-500">
                          {log.stepType} • {log.durationMs}ms
                        </p>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className={`text-xs font-semibold px-2 py-1 rounded ${
                          log.status === 'completed' ? 'bg-green-100 text-green-800' :
                          log.status === 'failed' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {log.status}
                        </span>
                        {expandedLogs.has(idx) ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        )}
                      </div>
                    </button>

                    {expandedLogs.has(idx) && (
                      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 space-y-2">
                        <div>
                          <p className="text-xs font-semibold text-gray-600 mb-1">Rules Evaluated:</p>
                          {log.rules.map((rule, rIdx) => (
                            <div key={rIdx} className="text-xs text-gray-600 ml-2">
                              <span className={rule.result ? 'text-green-700 font-semibold' : 'text-gray-500'}>
                                {rule.result ? '✓' : '✗'} {rule.condition}
                              </span>
                            </div>
                          ))}
                        </div>

                        {log.error && (
                          <div className="bg-red-50 border border-red-200 rounded p-2 text-xs text-red-700">
                            <strong>Error:</strong> {log.error}
                          </div>
                        )}

                        {log.approvalStatus && (
                          <div className="text-xs">
                            <strong>Approval:</strong>{' '}
                            <span className={log.approvalStatus === 'approved' ? 'text-green-600' : 'text-red-600'}>
                              {log.approvalStatus}
                            </span>
                          </div>
                        )}

                        <p className="text-xs text-gray-500">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setExecution(null)}
            className="btn-secondary"
          >
            ← New Execution
          </button>
        </div>
      )}
    </div>
  );
}
