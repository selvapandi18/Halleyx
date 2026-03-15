import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, Trash2, Edit } from 'lucide-react';
import { useWorkflows } from '../../hooks/useWorkflows';
import { Workflow, InputSchema, Step, Rule, FieldType } from '../../types';
import client from '../../api/client';

export default function WorkflowEditPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { getWorkflow, createWorkflow, updateWorkflow } = useWorkflows();

  const [workflow, setWorkflow] = useState<Workflow>({
    id: '',
    name: '',
    description: '',
    version: 1,
    is_active: true,
    input_schema: { fields: [] },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  const [steps, setSteps] = useState<Step[]>([]);
  const [rules, setRules] = useState<Record<string, Rule[]>>({});
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);

  useEffect(() => {
    if (id) {
      loadWorkflow();
    }
  }, [id]);

  const loadWorkflow = async () => {
    try {
      const data = await getWorkflow(id!);
      setWorkflow(data as any);
      setSteps(data.steps || []);
      setRules(data.rules || {});
    } catch (err) {
      setError('Failed to load workflow');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWorkflow = async () => {
    if (!workflow.name.trim()) {
      setError('Workflow name is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: workflow.name,
        description: workflow.description,
        input_schema: workflow.input_schema,
        is_active: workflow.is_active
      };

      if (id) {
        await updateWorkflow(id, payload);
      } else {
        const created = await createWorkflow(payload);
        navigate(`/workflows/${created.id}/edit`);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save workflow');
    } finally {
      setSaving(false);
    }
  };

  const handleAddField = () => {
    const newField: any = { name: 'field_' + Date.now(), type: 'string', required: false };
    setWorkflow({
      ...workflow,
      input_schema: {
        fields: [...workflow.input_schema.fields, newField]
      }
    });
  };

  const handleRemoveField = (index: number) => {
    setWorkflow({
      ...workflow,
      input_schema: {
        fields: workflow.input_schema.fields.filter((_, i) => i !== index)
      }
    });
  };

  const handleAddStep = async () => {
    if (!id) {
      setError('Please save the workflow first');
      return;
    }

    const stepName = prompt('Enter step name:');
    if (!stepName) return;

    const stepType = prompt('Enter step type (task, approval, notification):') as any;
    if (!['task', 'approval', 'notification'].includes(stepType)) {
      setError('Invalid step type');
      return;
    }

    try {
      const response = await client.post<Step>(`/workflows/${id}/steps`, {
        name: stepName,
        step_type: stepType,
        metadata: {}
      });
      setSteps([...steps, response.data]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add step');
    }
  };

  const handleDeleteStep = async (stepId: string) => {
    if (!confirm('Delete this step?')) return;

    try {
      await client.delete(`/steps/${stepId}`);
      setSteps(steps.filter(s => s.id !== stepId));
    } catch (err) {
      setError('Failed to delete step');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">{id ? 'Edit Workflow' : 'Create Workflow'}</h1>
        {id && <span className="text-gray-500">Version {workflow.version}</span>}
      </div>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>}

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <>
          {/* Workflow Details */}
          <div className="card p-6 space-y-4">
            <h2 className="text-xl font-bold mb-4">Workflow Details</h2>

            <div>
              <label className="label">Name *</label>
              <input
                type="text"
                value={workflow.name}
                onChange={(e) => setWorkflow({ ...workflow, name: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                value={workflow.description || ''}
                onChange={(e) => setWorkflow({ ...workflow, description: e.target.value })}
                className="input min-h-24"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_active"
                checked={workflow.is_active}
                onChange={(e) => setWorkflow({ ...workflow, is_active: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="is_active" className="text-sm font-medium text-gray-700">Active</label>
            </div>

            <button
              onClick={handleSaveWorkflow}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? 'Saving...' : id ? 'Update Workflow' : 'Create Workflow'}
            </button>
          </div>

          {id && (
            <>
              {/* Input Schema */}
              <div className="card p-6 space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Input Fields</h2>
                  <button onClick={handleAddField} className="btn-primary flex items-center space-x-2">
                    <Plus size={18} />
                    <span>Add Field</span>
                  </button>
                </div>

                {workflow.input_schema.fields.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No fields defined yet</p>
                ) : (
                  <div className="space-y-3">
                    {workflow.input_schema.fields.map((field, idx) => (
                      <div key={idx} className="flex gap-2 items-end">
                        <div className="flex-1">
                          <label className="label text-xs">Name</label>
                          <input
                            type="text"
                            value={field.name}
                            onChange={(e) => {
                              const updated = [...workflow.input_schema.fields];
                              updated[idx].name = e.target.value;
                              setWorkflow({ ...workflow, input_schema: { fields: updated } });
                            }}
                            className="input text-sm"
                          />
                        </div>
                        <div>
                          <label className="label text-xs">Type</label>
                          <select
                            value={field.type}
                            onChange={(e) => {
                              const updated = [...workflow.input_schema.fields];
                              updated[idx].type = e.target.value as FieldType;
                              setWorkflow({ ...workflow, input_schema: { fields: updated } });
                            }}
                            className="input text-sm"
                          >
                            <option value="string">String</option>
                            <option value="number">Number</option>
                            <option value="boolean">Boolean</option>
                            <option value="date">Date</option>
                          </select>
                        </div>
                        <label className="flex items-center space-x-1">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => {
                              const updated = [...workflow.input_schema.fields];
                              updated[idx].required = e.target.checked;
                              setWorkflow({ ...workflow, input_schema: { fields: updated } });
                            }}
                            className="w-4 h-4"
                          />
                          <span className="text-xs text-gray-700">Required</span>
                        </label>
                        <button
                          onClick={() => handleRemoveField(idx)}
                          className="btn-danger p-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Steps */}
              <div className="card p-6 space-y-4">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">Steps ({steps.length})</h2>
                  <button onClick={handleAddStep} className="btn-primary flex items-center space-x-2">
                    <Plus size={18} />
                    <span>Add Step</span>
                  </button>
                </div>

                {steps.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No steps defined yet</p>
                ) : (
                  <div className="space-y-2">
                    {steps.map((step) => (
                      <div key={step.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                        <div>
                          <p className="font-medium">{step.name}</p>
                          <p className="text-xs text-gray-500">{step.step_type} • Order: {step.step_order}</p>
                        </div>
                        <div className="space-x-2">
                          <button
                            onClick={() => navigate(`/workflows/${id}/steps/${step.id}/rules`)}
                            className="btn-secondary text-sm py-1 px-3"
                          >
                            Manage Rules
                          </button>
                          <button
                            onClick={() => handleDeleteStep(step.id)}
                            className="btn-danger p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
