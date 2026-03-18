import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical, Plus, Pencil, Trash2,
  AlertTriangle, ChevronRight, CheckCircle, XCircle
} from 'lucide-react';
import { steps as stepsApi, rules as rulesApi } from '../api/axios';
import Loader from '../components/Loader';
import Modal  from '../components/Modal';

function SortableRule({ rule, stepMap, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: rule._id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 999 : 'auto', position: 'relative' };
  const isDef = rule.condition?.trim().toUpperCase() === 'DEFAULT';

  return (
    <tr ref={setNodeRef} style={style}>
      <td className="px-4 py-3 w-10">
        <button {...attributes} {...listeners}
          className="text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing">
          <GripVertical size={15} />
        </button>
      </td>
      <td className="px-4 py-3 w-14">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full
          text-xs font-bold"
          style={{ background: 'rgba(139,92,246,0.25)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>
          {rule.priority}
        </span>
      </td>
      <td className="px-4 py-3 max-w-xs">
        {isDef ? (
          <span className="text-xs font-mono px-2.5 py-1 rounded-lg font-semibold"
            style={{ background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>
            DEFAULT
          </span>
        ) : (
          <code className="text-xs font-mono break-all"
            style={{ color: '#67e8f9' }}>
            {rule.condition}
          </code>
        )}
      </td>
      <td className="px-4 py-3 text-sm whitespace-nowrap">
        {rule.next_step_id
          ? <span style={{ color: '#34d399' }}>{stepMap[rule.next_step_id] || rule.next_step_id}</span>
          : <span className="italic text-gray-500">End Workflow</span>}
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-1.5">
          <button onClick={() => onEdit(rule)}
            className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
            <Pencil size={13} />
          </button>
          <button onClick={() => onDelete(rule)}
            className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

function RuleForm({ form, setForm, allSteps, syntax }) {
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
        <input type="checkbox" checked={form.isDefault}
          onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked, condition: e.target.checked ? 'DEFAULT' : '' }))}
          className="w-4 h-4 rounded accent-violet-500" />
        <span className="text-sm font-medium text-gray-300">DEFAULT rule (catch-all fallback)</span>
      </label>
      {!form.isDefault && (
        <div>
          <label className="label-dark">Condition <span className="text-red-400">*</span></label>
          <div className="relative">
            <input type="text" value={form.condition}
              onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value }))}
              placeholder="amount > 100 && country == 'US'"
              className="input-dark pr-9 font-mono text-xs text-cyan-300"
              style={syntax.checked ? { borderColor: syntax.valid ? '#10b981' : '#ef4444' } : {}} />
            {syntax.checked && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {syntax.valid
                  ? <CheckCircle size={15} className="text-emerald-400" />
                  : <XCircle    size={15} className="text-red-400" />}
              </span>
            )}
          </div>
          {syntax.checked && !syntax.valid && (
            <p className="text-xs text-red-400 mt-1">{syntax.error}</p>
          )}
        </div>
      )}
      <div>
        <label className="label-dark">Next Step</label>
        <select value={form.next_step_id || ''} onChange={(e) => setForm((f) => ({ ...f, next_step_id: e.target.value || null }))}
          className="input-dark" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <option value="" style={{ background: '#1e293b' }}>End Workflow</option>
          {allSteps.map((s) => (
            <option key={s._id} value={s._id} style={{ background: '#1e293b' }}>
              [{s.step_type}] {s.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default function RuleEditor() {
  const { stepId } = useParams();
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState(null);
  const [stepInfo,     setStepInfo]     = useState(null);
  const [workflowInfo, setWorkflowInfo] = useState(null);
  const [allSteps,     setAllSteps]     = useState([]);
  const [ruleList,     setRuleList]     = useState([]);
  const [addOpen,      setAddOpen]      = useState(false);
  const [editTarget,   setEditTarget]   = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form,     setForm]     = useState({ isDefault: false, condition: '', next_step_id: null });
  const [saving,   setSaving]   = useState(false);
  const [syntax,   setSyntax]   = useState({ checked: false, valid: true, error: '' });
  const sensors = useSensors(useSensor(PointerSensor));

  const loadAll = useCallback(async () => {
    try {
      setLoading(true); setError(null);
      const stepRes  = await stepsApi.getById(stepId);
      setStepInfo(stepRes.data);
      setWorkflowInfo(stepRes.data.Workflow || null);
      const stepsRes = await stepsApi.getAll(stepRes.data.workflow_id);
      setAllSteps(stepsRes.data || []);
      const rulesRes = await rulesApi.getAll(stepId);
      setRuleList([...(rulesRes.data || [])].sort((a, b) => a.priority - b.priority));
    } catch { setError('Failed to load.'); toast.error('Failed to load rule editor.'); }
    finally  { setLoading(false); }
  }, [stepId]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (form.isDefault || !form.condition.trim()) { setSyntax({ checked: false, valid: true, error: '' }); return; }
    const t = setTimeout(() => {
      try {
        const expr = form.condition.replace(/contains\s*\([^)]*\)/g, 'true').replace(/startsWith\s*\([^)]*\)/g, 'true').replace(/endsWith\s*\([^)]*\)/g, 'true').replace(/\b[a-zA-Z_]\w*\b/g, '0');
        new Function(`"use strict"; return (${expr});`); // eslint-disable-line no-new-func
        setSyntax({ checked: true, valid: true, error: '' });
      } catch (err) { setSyntax({ checked: true, valid: false, error: err.message }); }
    }, 500);
    return () => clearTimeout(t);
  }, [form.condition, form.isDefault]);

  const stepMap    = Object.fromEntries(allSteps.map((s) => [s._id, s.name]));
  const hasDefault = ruleList.some((r) => r.condition?.trim().toUpperCase() === 'DEFAULT');

  async function handleDragEnd({ active, over }) {
    if (!over || active.id === over.id) return;
    const reordered = arrayMove(ruleList,
      ruleList.findIndex((r) => r._id === active.id),
      ruleList.findIndex((r) => r._id === over.id)
    ).map((r, i) => ({ ...r, priority: i + 1 }));
    setRuleList(reordered);
    try {
      await Promise.all(reordered.map((r) => rulesApi.update(r._id, { priority: r.priority })));
      toast.success('Order saved.');
    } catch { toast.error('Failed to save order.'); await loadAll(); }
  }

  async function handleSave(isEdit) {
    const cond = form.isDefault ? 'DEFAULT' : form.condition.trim();
    if (!cond) { toast.error('Condition is required.'); return; }
    if (!form.isDefault && syntax.checked && !syntax.valid) { toast.error('Fix condition syntax.'); return; }
    setSaving(true);
    try {
      if (isEdit) {
        await rulesApi.update(editTarget._id, { condition: cond, next_step_id: form.next_step_id || null });
        setEditTarget(null); toast.success('Rule updated.');
      } else {
        const nextPrio = ruleList.length > 0 ? Math.max(...ruleList.map((r) => r.priority)) + 1 : 1;
        await rulesApi.create(stepId, { condition: cond, next_step_id: form.next_step_id || null, priority: nextPrio });
        setAddOpen(false); toast.success('Rule added.');
      }
      await loadAll();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed.'); } finally { setSaving(false); }
  }

  async function handleDelete() {
    try {
      await rulesApi.remove(deleteTarget._id);
      toast.success('Rule deleted.'); setDeleteTarget(null); await loadAll();
    } catch { toast.error('Failed to delete rule.'); }
  }

  function openAdd()  { setForm({ isDefault: false, condition: '', next_step_id: null }); setSyntax({ checked: false, valid: true, error: '' }); setAddOpen(true); }
  function openEdit(r){ const isDef = r.condition?.trim().toUpperCase() === 'DEFAULT'; setForm({ isDefault: isDef, condition: isDef ? '' : r.condition, next_step_id: r.next_step_id || null }); setSyntax({ checked: false, valid: true, error: '' }); setEditTarget(r); }

  if (loading) return <Loader fullScreen />;
  if (error)   return (
    <div className="min-h-screen pt-16 flex items-center justify-center"
      style={{ background: 'linear-gradient(135deg, #0f172a, #1e1b4b, #0f172a)' }}>
      <div className="glass p-6 text-red-400 text-sm max-w-md">
        {error} <button onClick={loadAll} className="underline ml-2 text-violet-400">Retry</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen pt-16"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}>
      <Toaster position="top-right"
        toastOptions={{ style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' } }} />

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm mb-6 flex-wrap">
          <Link to="/workflows" className="text-gray-400 hover:text-violet-400 transition-colors">Workflows</Link>
          <ChevronRight size={13} className="text-gray-600" />
          {workflowInfo && (
            <><Link to={`/workflows/${workflowInfo._id}/edit`}
              className="text-gray-400 hover:text-violet-400 transition-colors">{workflowInfo.name}</Link>
            <ChevronRight size={13} className="text-gray-600" /></>
          )}
          <span className="text-gray-400">{stepInfo?.name}</span>
          <ChevronRight size={13} className="text-gray-600" />
          <span className="text-white font-medium">Rules</span>
        </nav>

        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white">{stepInfo?.name}</h1>
            <div className="flex items-center gap-2 mt-1.5">
              <span className={`badge-${stepInfo?.step_type}`}>{stepInfo?.step_type}</span>
              <span className="text-sm text-gray-400">{ruleList.length} rules</span>
            </div>
          </div>
          <button onClick={openAdd} className="btn-primary"
            style={{ boxShadow: '0 0 20px rgba(139,92,246,0.3)' }}>
            <Plus size={15} /> Add Rule
          </button>
        </div>

        {/* No DEFAULT warning */}
        {!hasDefault && ruleList.length > 0 && (
          <div className="flex items-start gap-3 p-4 rounded-xl mb-5"
            style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.25)' }}>
            <AlertTriangle size={17} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-300">No DEFAULT rule</p>
              <p className="text-xs text-amber-400/70 mt-0.5">Executions may fail if no condition matches.</p>
            </div>
          </div>
        )}

        {/* Rules table */}
        <div className="glass overflow-hidden mb-8">
          {ruleList.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-gray-400 text-base">No rules yet.</p>
              <p className="text-gray-500 text-sm mt-1">Click "Add Rule" to define routing logic.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                    <th className="px-4 py-3 w-10" />
                    {['Priority', 'Condition', 'Next Step', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold
                        text-gray-400 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={ruleList.map((r) => r._id)} strategy={verticalListSortingStrategy}>
                    <tbody>
                      {ruleList.map((rule, idx) => (
                        <tr key={rule._id}
                          style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                          <td className="px-4 py-3 w-10">
                            <button className="text-gray-600 hover:text-gray-400 cursor-grab active:cursor-grabbing">
                              <GripVertical size={15} />
                            </button>
                          </td>
                          <td className="px-4 py-3 w-14">
                            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold"
                              style={{ background: 'rgba(139,92,246,0.25)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>
                              {rule.priority}
                            </span>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {rule.condition?.trim().toUpperCase() === 'DEFAULT' ? (
                              <span className="text-xs font-mono px-2.5 py-1 rounded-lg font-semibold"
                                style={{ background: 'rgba(139,92,246,0.2)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>
                                DEFAULT
                              </span>
                            ) : (
                              <code className="text-xs font-mono break-all" style={{ color: '#67e8f9' }}>
                                {rule.condition}
                              </code>
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm whitespace-nowrap">
                            {rule.next_step_id
                              ? <span style={{ color: '#34d399' }}>{stepMap[rule.next_step_id] || rule.next_step_id}</span>
                              : <span className="italic text-gray-500">End Workflow</span>}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5">
                              <button onClick={() => openEdit(rule)}
                                className="p-1.5 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
                                <Pencil size={13} />
                              </button>
                              <button onClick={() => setDeleteTarget(rule)}
                                className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </SortableContext>
                </DndContext>
              </table>
            </div>
          )}
        </div>

        {/* Steps reference */}
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Workflow Steps Reference
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {allSteps.map((s) => (
            <div key={s._id}
              className="flex items-center gap-2.5 p-3 rounded-xl transition-all"
              style={{
                background: s._id === stepId ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.03)',
                border: s._id === stepId ? '1px solid rgba(139,92,246,0.4)' : '1px solid rgba(255,255,255,0.07)'
              }}>
              <span className="w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shrink-0"
                style={{ background: 'rgba(139,92,246,0.25)', color: '#c4b5fd' }}>
                {s.order}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{s.name}</p>
                <span className={`badge-${s.step_type} mt-0.5 text-xs`}>{s.step_type}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add Rule" size="md">
        <RuleForm form={form} setForm={setForm} allSteps={allSteps} syntax={syntax} />
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setAddOpen(false)} className="btn-outline">Cancel</button>
          <button onClick={() => handleSave(false)} disabled={saving || (!form.isDefault && syntax.checked && !syntax.valid)} className="btn-primary">
            {saving ? 'Saving…' : 'Add Rule'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Rule" size="md">
        <RuleForm form={form} setForm={setForm} allSteps={allSteps} syntax={syntax} />
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setEditTarget(null)} className="btn-outline">Cancel</button>
          <button onClick={() => handleSave(true)} disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Update Rule'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Rule" size="sm">
        {deleteTarget?.condition?.trim().toUpperCase() === 'DEFAULT' && (
          <div className="flex items-start gap-2 p-3 rounded-xl mb-4"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <AlertTriangle size={15} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-sm text-red-400">Deleting the DEFAULT rule may cause execution failures.</p>
          </div>
        )}
        <p className="text-sm text-gray-300 mb-6">Delete this rule? This cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteTarget(null)} className="btn-outline">Cancel</button>
          <button onClick={handleDelete} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}