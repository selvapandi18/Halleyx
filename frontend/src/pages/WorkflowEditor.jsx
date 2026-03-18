import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  ArrowLeft, Save, Plus, Trash2, Pencil,
  Settings, ChevronRight, GripVertical
} from 'lucide-react';
import { workflows, steps as stepsApi } from '../api/axios';
import Loader from '../components/Loader';
import Modal  from '../components/Modal';

const STEP_TYPES = ['task', 'approval', 'notification'];
const ALL_ROLES  = ['manager', 'hr', 'finance', 'ceo', 'admin'];

function MetadataFields({ type, meta, onChange }) {
  const set = (k, v) => onChange({ ...meta, [k]: v });
  if (type === 'approval') return (
    <div className="space-y-3">
      <div>
        <label className="label-dark">Assignee Email</label>
        <input type="email" value={meta.assignee_email || ''}
          onChange={(e) => set('assignee_email', e.target.value)}
          className="input-dark" placeholder="manager@example.com" />
      </div>
      <div>
        <label className="label-dark">Instructions</label>
        <textarea value={meta.instructions || ''} rows={2}
          onChange={(e) => set('instructions', e.target.value)}
          className="input-dark resize-none" placeholder="Approval instructions…" />
      </div>
    </div>
  );
  if (type === 'notification') return (
    <div className="space-y-3">
      <div>
        <label className="label-dark">Channel</label>
        <select value={meta.channel || 'system'}
          onChange={(e) => set('channel', e.target.value)}
          className="input-dark"
          style={{ background: 'rgba(255,255,255,0.05)' }}>
          <option value="system" style={{ background: '#1e293b' }}>System</option>
          <option value="email"  style={{ background: '#1e293b' }}>Email</option>
          <option value="slack"  style={{ background: '#1e293b' }}>Slack</option>
        </select>
      </div>
      <div>
        <label className="label-dark">Message Template</label>
        <textarea value={meta.template || ''} rows={3}
          onChange={(e) => set('template', e.target.value)}
          className="input-dark resize-none font-mono text-xs text-cyan-300"
          placeholder="Use {field_name} for dynamic values" />
      </div>
    </div>
  );
  return (
    <div>
      <label className="label-dark">Instructions</label>
      <textarea value={meta.instructions || ''} rows={3}
        onChange={(e) => set('instructions', e.target.value)}
        className="input-dark resize-none" placeholder="Task instructions…" />
    </div>
  );
}

const DEF_STEP = { name: '', description: '', step_type: 'task', allowed_roles: [], metadata: {} };

const STEP_COLORS = {
  task:         { bg: 'rgba(59,130,246,0.2)',  border: 'rgba(59,130,246,0.4)',  text: '#93c5fd' },
  approval:     { bg: 'rgba(139,92,246,0.2)',  border: 'rgba(139,92,246,0.4)',  text: '#c4b5fd' },
  notification: { bg: 'rgba(6,182,212,0.2)',   border: 'rgba(6,182,212,0.4)',   text: '#67e8f9' }
};

export default function WorkflowEditor() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const isEdit   = Boolean(id);

  const [pageLoading, setPageLoading] = useState(isEdit);
  const [saving,      setSaving]      = useState(false);
  const [wfName,      setWfName]      = useState('');
  const [wfDesc,      setWfDesc]      = useState('');
  const [schema,      setSchema]      = useState([]);
  const [stepList,    setStepList]    = useState([]);

  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStep,   setEditingStep]   = useState(null);
  const [stepForm,      setStepForm]      = useState(DEF_STEP);
  const [stepSaving,    setStepSaving]    = useState(false);
  const [delStep,       setDelStep]       = useState(null);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await workflows.getById(id);
        const wf  = res.data;
        setWfName(wf.name || '');
        setWfDesc(wf.description || '');
        const fields = (wf.input_schema?.fields || []).map((f) => ({
          ...f,
          allowed_values: Array.isArray(f.allowed_values)
            ? f.allowed_values.join(', ') : (f.allowed_values || '')
        }));
        setSchema(fields);
        setStepList([...(wf.Steps || [])].sort((a, b) => a.order - b.order));
      } catch { toast.error('Failed to load workflow.'); }
      finally  { setPageLoading(false); }
    })();
  }, [id, isEdit]);

  async function handleSave() {
    if (!wfName.trim()) { toast.error('Workflow name is required.'); return; }
    const input_schema = {
      fields: schema.map((f) => ({
        name:     f.name.trim(), type: f.type, required: f.required,
        ...(f.allowed_values
          ? { allowed_values: f.allowed_values.split(',').map((v) => v.trim()).filter(Boolean) }
          : {})
      }))
    };
    setSaving(true);
    try {
      if (isEdit) {
        await workflows.update(id, { name: wfName, description: wfDesc, input_schema });
        toast.success('Workflow saved.');
      } else {
        const res = await workflows.create({ name: wfName, description: wfDesc, input_schema });
        toast.success('Workflow created.');
        navigate(`/workflows/${res.data._id}/edit`, { replace: true });
      }
    } catch (err) { toast.error(err.response?.data?.error || 'Save failed.'); }
    finally { setSaving(false); }
  }

  async function handleSaveStep() {
    if (!stepForm.name.trim()) { toast.error('Step name is required.'); return; }
    setStepSaving(true);
    try {
      if (editingStep) { await stepsApi.update(editingStep._id, stepForm); toast.success('Step updated.'); }
      else             { await stepsApi.create(id, stepForm); toast.success('Step added.'); }
      setStepModalOpen(false);
      await refreshSteps();
    } catch (err) { toast.error(err.response?.data?.error || 'Step save failed.'); }
    finally { setStepSaving(false); }
  }

  async function handleDeleteStep() {
    if (!delStep) return;
    try {
      await stepsApi.remove(delStep._id);
      toast.success('Step deleted.');
      setDelStep(null);
      await refreshSteps();
    } catch { toast.error('Failed to delete step.'); }
  }

  async function refreshSteps() {
    try {
      const res = await workflows.getById(id);
      setStepList([...(res.data.Steps || [])].sort((a, b) => a.order - b.order));
    } catch {}
  }

  function openEditStep(s) {
    setEditingStep(s);
    setStepForm({ name: s.name, description: s.description || '', step_type: s.step_type, allowed_roles: s.allowed_roles || [], metadata: s.metadata || {} });
    setStepModalOpen(true);
  }

  if (pageLoading) return <Loader fullScreen />;

  return (
    <div
      className="min-h-screen pt-16"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}
    >
      <Toaster position="top-right"
        toastOptions={{ style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' } }} />

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-6">
          <Link to="/workflows" className="text-gray-400 hover:text-violet-400 transition-colors">
            Workflows
          </Link>
          <ChevronRight size={14} className="text-gray-600" />
          <span className="text-white font-medium">
            {isEdit ? wfName || 'Edit Workflow' : 'New Workflow'}
          </span>
        </nav>

        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/workflows')}
              className="p-2 rounded-xl text-gray-400 hover:text-white
                hover:bg-white/10 transition-all">
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-white">
                {isEdit ? 'Edit Workflow' : 'New Workflow'}
              </h1>
              <p className="text-gray-400 text-sm mt-0.5">
                {isEdit ? `Editing: ${wfName}` : 'Create a new automation workflow'}
              </p>
            </div>
          </div>
          <button onClick={handleSave} disabled={saving} className="btn-primary"
            style={{ boxShadow: '0 0 30px rgba(139,92,246,0.4)' }}>
            <Save size={15} />
            {saving ? 'Saving…' : 'Save Workflow'}
          </button>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Left: Details */}
          <div className="glass p-6 space-y-4">
            <h2 className="font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-1 h-5 rounded-full"
                style={{ background: 'linear-gradient(to bottom, #7c3aed, #06b6d4)' }} />
              Workflow Details
            </h2>
            <div>
              <label className="label-dark">Name <span className="text-red-400">*</span></label>
              <input type="text" value={wfName} onChange={(e) => setWfName(e.target.value)}
                className="input-dark" placeholder="e.g. Expense Approval" />
            </div>
            <div>
              <label className="label-dark">Description</label>
              <textarea value={wfDesc} onChange={(e) => setWfDesc(e.target.value)}
                rows={3} className="input-dark resize-none"
                placeholder="What does this workflow do?" />
            </div>
          </div>

          {/* Right: Schema */}
          <div className="glass p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white flex items-center gap-2">
                <span className="w-1 h-5 rounded-full"
                  style={{ background: 'linear-gradient(to bottom, #7c3aed, #06b6d4)' }} />
                Input Schema
              </h2>
              <button
                onClick={() => setSchema((p) => [...p,
                  { name: '', type: 'string', required: false, allowed_values: '' }])}
                className="btn-outline-purple text-xs px-3 py-1.5"
              >
                <Plus size={13} /> Add Field
              </button>
            </div>

            {schema.length === 0 ? (
              <p className="text-sm text-gray-500 italic text-center py-6">
                No fields yet. Click "Add Field" to start.
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {schema.map((f, idx) => (
                  <div key={idx}
                    className="p-3 rounded-xl space-y-2"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="label-xs-dark">Field Name</label>
                        <input type="text" value={f.name}
                          onChange={(e) => setSchema((p) => p.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))}
                          className="input-sm-dark" placeholder="amount" />
                      </div>
                      <div>
                        <label className="label-xs-dark">Type</label>
                        <select value={f.type}
                          onChange={(e) => setSchema((p) => p.map((x, i) => i === idx ? { ...x, type: e.target.value } : x))}
                          className="input-sm-dark" style={{ background: 'rgba(255,255,255,0.05)' }}>
                          <option value="string"  style={{ background: '#1e293b' }}>string</option>
                          <option value="number"  style={{ background: '#1e293b' }}>number</option>
                          <option value="boolean" style={{ background: '#1e293b' }}>boolean</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="label-xs-dark">Allowed Values (comma separated)</label>
                      <input type="text" value={f.allowed_values || ''}
                        onChange={(e) => setSchema((p) => p.map((x, i) => i === idx ? { ...x, allowed_values: e.target.value } : x))}
                        className="input-sm-dark" placeholder="High, Medium, Low" />
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={f.required}
                          onChange={(e) => setSchema((p) => p.map((x, i) => i === idx ? { ...x, required: e.target.checked } : x))}
                          className="w-3.5 h-3.5 rounded accent-violet-500" />
                        <span className="text-xs text-gray-400">Required</span>
                      </label>
                      <button onClick={() => setSchema((p) => p.filter((_, i) => i !== idx))}
                        className="p-1 text-red-500 hover:text-red-400 hover:bg-red-500/10
                          rounded transition-all">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Steps section */}
        <div className="glass p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <span className="w-1 h-5 rounded-full"
                style={{ background: 'linear-gradient(to bottom, #7c3aed, #06b6d4)' }} />
              Steps
            </h2>
            {isEdit && (
              <button
                onClick={() => { setEditingStep(null); setStepForm(DEF_STEP); setStepModalOpen(true); }}
                className="btn-primary text-xs px-4 py-2"
              >
                <Plus size={14} /> Add Step
              </button>
            )}
          </div>

          {!isEdit ? (
            <p className="text-sm text-gray-500 italic text-center py-6">
              Save the workflow first to add steps.
            </p>
          ) : stepList.length === 0 ? (
            <p className="text-sm text-gray-500 italic text-center py-6">
              No steps yet. Click "Add Step" to begin.
            </p>
          ) : (
            <div className="space-y-3">
              {stepList.map((s) => {
                const c = STEP_COLORS[s.step_type] || STEP_COLORS.task;
                return (
                  <div
                    key={s._id}
                    className="flex items-center gap-4 p-4 rounded-xl transition-all"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.07)'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(139,92,246,0.3)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
                  >
                    <GripVertical size={16} className="text-gray-600 shrink-0 cursor-grab" />
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center
                        text-sm font-bold shrink-0"
                      style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}
                    >
                      {s.order}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{s.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className={`badge-${s.step_type}`}>{s.step_type}</span>
                        {(s.allowed_roles || []).map((r) => (
                          <span key={r}
                            className="text-xs px-1.5 py-0.5 rounded-full"
                            style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.25)' }}>
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => navigate(`/rules/${s._id}`)}
                        className="btn-outline-purple text-xs px-2.5 py-1.5">
                        <Settings size={12} /> Rules
                      </button>
                      <button onClick={() => openEditStep(s)}
                        className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => setDelStep(s)}
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Step Modal */}
      <Modal isOpen={stepModalOpen} onClose={() => setStepModalOpen(false)}
        title={editingStep ? 'Edit Step' : 'Add Step'} size="md">
        <div className="space-y-4">
          <div>
            <label className="label-dark">Name <span className="text-red-400">*</span></label>
            <input type="text" value={stepForm.name}
              onChange={(e) => setStepForm({ ...stepForm, name: e.target.value })}
              className="input-dark" placeholder="Step name" />
          </div>
          <div>
            <label className="label-dark">Description</label>
            <textarea value={stepForm.description}
              onChange={(e) => setStepForm({ ...stepForm, description: e.target.value })}
              rows={2} className="input-dark resize-none" placeholder="Optional" />
          </div>
          <div>
            <label className="label-dark">Step Type</label>
            <select value={stepForm.step_type}
              onChange={(e) => setStepForm({ ...stepForm, step_type: e.target.value, metadata: {}, allowed_roles: [] })}
              className="input-dark" style={{ background: 'rgba(255,255,255,0.05)' }}>
              {STEP_TYPES.map((t) => <option key={t} value={t} style={{ background: '#1e293b' }}>{t}</option>)}
            </select>
          </div>
          {stepForm.step_type === 'approval' && (
            <div>
              <label className="label-dark">Allowed Roles</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {ALL_ROLES.map((r) => {
                  const checked = (stepForm.allowed_roles || []).includes(r);
                  return (
                    <button key={r}
                      onClick={() => {
                        const prev = stepForm.allowed_roles || [];
                        setStepForm({ ...stepForm, allowed_roles: checked ? prev.filter((x) => x !== r) : [...prev, r] });
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
                      style={{
                        background: checked ? 'rgba(139,92,246,0.3)' : 'rgba(255,255,255,0.05)',
                        border:     checked ? '1px solid rgba(139,92,246,0.5)' : '1px solid rgba(255,255,255,0.1)',
                        color:      checked ? '#c4b5fd' : '#94a3b8'
                      }}>
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <MetadataFields type={stepForm.step_type} meta={stepForm.metadata}
            onChange={(meta) => setStepForm({ ...stepForm, metadata: meta })} />
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setStepModalOpen(false)} className="btn-outline">Cancel</button>
            <button onClick={handleSaveStep} disabled={stepSaving} className="btn-primary">
              {stepSaving ? 'Saving…' : editingStep ? 'Update' : 'Add Step'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!delStep} onClose={() => setDelStep(null)} title="Delete Step" size="sm">
        <p className="text-sm text-gray-300 mb-6">
          Delete <span className="text-white font-semibold">"{delStep?.name}"</span>?
          All rules will also be deleted.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDelStep(null)} className="btn-outline">Cancel</button>
          <button onClick={handleDeleteStep} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}