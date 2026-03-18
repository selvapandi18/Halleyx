import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  CheckCircle, XCircle, Clock, AlertCircle,
  Play, RotateCcw, ChevronRight, ShieldAlert,
  ChevronDown, ChevronUp, User
} from 'lucide-react';
import { workflows, executions, steps as stepsApi } from '../api/axios';
import Loader from '../components/Loader';

const TERMINAL  = ['completed', 'failed', 'canceled'];
const ALL_ROLES = [
  { value: 'manager', label: 'Manager' },
  { value: 'hr',      label: 'HR'      },
  { value: 'finance', label: 'Finance' },
  { value: 'ceo',     label: 'CEO'     },
  { value: 'admin',   label: 'Admin'   }
];

function sameId(a, b) {
  if (!a || !b) return false;
  return String(a) === String(b);
}

function fmt(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleTimeString();
}

function calcDur(a, b) {
  if (!a || !b) return null;
  const ms = new Date(b) - new Date(a);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function LogCard({ log }) {
  const [open, setOpen] = useState(false);
  const d = calcDur(log.started_at, log.ended_at);
  const borderColor = log.status === 'completed' ? '#10b981'
    : log.status === 'rejected' || log.status === 'failed' ? '#ef4444' : '#f59e0b';

  return (
    <div className="rounded-xl overflow-hidden transition-all"
      style={{ border: `1px solid rgba(255,255,255,0.08)`, borderLeft: `3px solid ${borderColor}`, background: 'rgba(15,23,42,0.8)' }}>
      <button onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4
          hover:bg-white/5 transition-all text-left">
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`badge-${log.step_type}`}>{log.step_type}</span>
          <span className="font-semibold text-white text-sm">{log.step_name}</span>
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
            ${log.status === 'completed' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : log.status === 'rejected' || log.status === 'failed'
                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
            {log.status}
          </span>
          {d && (
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <Clock size={10} /> {d}
            </span>
          )}
        </div>
        {open ? <ChevronUp size={15} className="text-gray-500 shrink-0" />
               : <ChevronDown size={15} className="text-gray-500 shrink-0" />}
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-4"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="pt-4">
            {(log.evaluated_rules || []).length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  Rules Evaluated
                </p>
                <div className="space-y-1.5">
                  {log.evaluated_rules.map((r, i) => (
                    <div key={i}
                      className="flex items-start gap-2 px-3 py-2 rounded-lg"
                      style={{
                        background: r.result ? 'rgba(16,185,129,0.08)' : 'rgba(255,255,255,0.03)',
                        border: r.result ? '1px solid rgba(16,185,129,0.2)' : '1px solid rgba(255,255,255,0.06)'
                      }}>
                      {r.result
                        ? <CheckCircle size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                        : <XCircle    size={13} className="text-gray-600 shrink-0 mt-0.5" />}
                      <code className="text-xs font-mono break-all" style={{ color: '#67e8f9' }}>
                        {r.condition}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {log.selected_next_step && (
              <div className="flex items-center gap-2 text-sm mb-3">
                <span className="text-gray-500">Next Step:</span>
                <span className="font-medium text-emerald-400">{log.selected_next_step}</span>
              </div>
            )}

            {log.notification_message && (
              <div className="p-3 rounded-xl mb-3"
                style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}>
                <p className="text-xs text-cyan-500 font-semibold mb-1 uppercase tracking-wider">
                  Notification ({log.channel})
                </p>
                <p className="text-sm text-cyan-300">{log.notification_message}</p>
              </div>
            )}

            {log.approver_name && (
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ background: 'rgba(139,92,246,0.3)', color: '#c4b5fd' }}>
                  {log.approver_name.charAt(0).toUpperCase()}
                </div>
                <div className="text-sm">
                  <span className="text-gray-400">
                    {log.action === 'reject' ? 'Rejected' : 'Approved'} by{' '}
                  </span>
                  <span className="text-white font-medium">{log.approver_name}</span>
                  {log.approver_role && (
                    <span className="text-violet-400 ml-1">({log.approver_role})</span>
                  )}
                </div>
              </div>
            )}

            {log.error_message && (
              <div className="flex items-start gap-2 p-3 rounded-xl mb-3"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <AlertCircle size={13} className="text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-400">{log.error_message}</p>
              </div>
            )}

            <div className="flex gap-6 text-xs text-gray-600">
              <span>Started: {fmt(log.started_at)}</span>
              <span>Ended: {fmt(log.ended_at)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ExecutionPage() {
  const { workflowId } = useParams();
  const navigate       = useNavigate();

  const [workflow,    setWorkflow]    = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [allSteps,    setAllSteps]    = useState([]);

  const [triggeredBy, setTriggeredBy] = useState('');
  const [formData,    setFormData]    = useState({});
  const [formErrors,  setFormErrors]  = useState({});
  const [starting,    setStarting]    = useState(false);

  const [section,   setSection]   = useState(1);
  const [execution, setExecution] = useState(null);
  const [execId,    setExecId]    = useState(null);

  const [currentStep,        setCurrentStep]        = useState(null);
  const [currentStepLoading, setCurrentStepLoading] = useState(false);

  const [approverName, setApproverName] = useState('');
  const [approverRole, setApproverRole] = useState('');
  const [approving,    setApproving]    = useState(false);

  const pollRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await workflows.getById(workflowId);
        setWorkflow(res.data);
        setAllSteps([...(res.data.Steps || [])].sort((a, b) => a.order - b.order));
      } catch { toast.error('Failed to load workflow.'); }
      finally  { setPageLoading(false); }
    })();
  }, [workflowId]);

  useEffect(() => {
    if (!execution?.current_step_id) { setCurrentStep(null); return; }
    setCurrentStepLoading(true);
    stepsApi.getById(String(execution.current_step_id))
      .then((r) => setCurrentStep(r.data))
      .catch(() => setCurrentStep(null))
      .finally(() => setCurrentStepLoading(false));
  }, [execution?.current_step_id]);

  useEffect(() => { setApproverName(''); setApproverRole(''); }, [execution?.current_step_id]);
  useEffect(() => () => clearInterval(pollRef.current), []);

  const pollOnce = useCallback(async (id) => {
    try {
      const res  = await executions.getById(id);
      const exec = res.data;
      setExecution(exec);
      if (TERMINAL.includes(exec.status)) {
        clearInterval(pollRef.current); pollRef.current = null; setSection(3);
      }
    } catch {}
  }, []);

  function startPolling(id) {
    clearInterval(pollRef.current);
    pollRef.current = setInterval(() => pollOnce(id), 2000);
  }

  const schema = workflow?.input_schema?.fields || [];

  function setField(name, value) {
    setFormData((f) => ({ ...f, [name]: value }));
    setFormErrors((e) => ({ ...e, [name]: null }));
  }

  function validateForm() {
    const errs = {};
    schema.forEach((f) => {
      const val = formData[f.name];
      if (f.required && (val === undefined || val === null || val === '')) errs[f.name] = `${f.name} is required.`;
    });
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit() {
    if (!validateForm()) return;
    setStarting(true);
    try {
      const payload = { triggered_by: triggeredBy.trim() || null, ...formData };
      schema.forEach((f) => {
        if (f.type === 'number' && payload[f.name] !== undefined && payload[f.name] !== '') payload[f.name] = Number(payload[f.name]);
      });
      const startRes = await workflows.execute(workflowId, payload);
      const mongoId  = String(startRes.data._id || startRes.data.id);
      setExecId(mongoId);
      const fullRes  = await executions.getById(mongoId);
      const exec     = fullRes.data;
      setExecution(exec);
      setSection(2);
      if (TERMINAL.includes(exec.status)) { setSection(3); }
      else { startPolling(mongoId); }
    } catch (err) { toast.error(err.response?.data?.error || 'Submission failed.'); }
    finally { setStarting(false); }
  }

  async function handleApprove(action) {
    if (!approverName.trim()) { toast.error('Please enter your name.'); return; }
    if (!approverRole)        { toast.error('Please select your role.'); return; }
    const currentId = String(execution?._id || execId);
    setApproving(true);
    try {
      const res     = await executions.approve(currentId, {
        action,
        approver_id:   `${approverRole}_${Date.now()}`,
        approver_name: approverName.trim(),
        approver_role: approverRole
      });
      const updated = res.data;
      setExecution(updated);
      setApproverName(''); setApproverRole('');
      toast.success(action === 'approve' ? 'Step approved!' : 'Step rejected.');
      if (TERMINAL.includes(updated.status)) {
        clearInterval(pollRef.current); pollRef.current = null; setSection(3);
      } else { startPolling(String(updated._id || currentId)); }
    } catch (err) { toast.error(err.response?.data?.error || 'Action failed.'); }
    finally { setApproving(false); }
  }

  async function handleRetry() {
    const currentId = String(execution?._id || execId);
    try {
      const res = await executions.retry(currentId);
      setExecution(res.data); setSection(2);
      if (!TERMINAL.includes(res.data.status)) startPolling(String(res.data._id || currentId));
      toast.success('Retried.');
    } catch (err) { toast.error(err.response?.data?.error || 'Retry failed.'); }
  }

  function handleReset() {
    clearInterval(pollRef.current); pollRef.current = null;
    setExecution(null); setExecId(null); setCurrentStep(null);
    setFormData({}); setFormErrors({}); setTriggeredBy('');
    setApproverName(''); setApproverRole(''); setSection(1);
  }

  const isApprovalPending =
    execution?.status === 'pending' &&
    !currentStepLoading &&
    currentStep?.step_type === 'approval';

  const pendingLogEntry = (execution?.logs || []).slice().reverse().find(
    (l) => sameId(l.step_id, execution?.current_step_id) && l.status === 'pending'
  );
  const requiredRoles   = pendingLogEntry?.required_roles || currentStep?.allowed_roles || [];
  const availableRoles  = requiredRoles.length > 0 ? ALL_ROLES.filter((r) => requiredRoles.includes(r.value)) : ALL_ROLES;
  const roleIsAuthorized = approverRole !== '' && (requiredRoles.length === 0 || requiredRoles.includes(approverRole));
  const requiredLabel    = requiredRoles.length > 0 ? requiredRoles.map((r) => r.charAt(0).toUpperCase() + r.slice(1)).join(' or ') : 'Any role';

  const completedStepIds = new Set(
    (execution?.logs || []).filter((l) => l.status === 'completed').map((l) => String(l.step_id))
  );

  if (pageLoading) return <Loader fullScreen />;

  const pageBg = { background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' };
  const toastStyle = { style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' } };

  return (
    <div className="min-h-screen" style={pageBg}>
      <Toaster position="top-right" toastOptions={toastStyle} />

      {/* Top bar */}
      <div className="pt-16" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(12px)' }}>
        <div className="max-w-2xl mx-auto px-6 py-4 flex items-center gap-2 text-sm">
          <button onClick={() => navigate('/workflows')} className="text-gray-400 hover:text-violet-400 transition-colors">
            Workflows
          </button>
          <ChevronRight size={13} className="text-gray-600" />
          <span className="font-medium"
            style={{ background: 'linear-gradient(to right, #a78bfa, #22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {workflow?.name}
          </span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-10">

        {/* ── SECTION 1 ── */}
        {section === 1 && (
          <div>
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-white mb-2"
                style={{ background: 'linear-gradient(to right, #e2d9f3, #a5f3fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {workflow?.name}
              </h1>
              {workflow?.description && <p className="text-gray-400">{workflow.description}</p>}
              <p className="text-xs text-gray-600 mt-2">{allSteps.length} steps · No account required</p>
            </div>

            <div className="glass p-7 space-y-5">
              <div>
                <label className="label-dark">
                  Your Name <span className="text-gray-500">(optional)</span>
                </label>
                <input type="text" value={triggeredBy} onChange={(e) => setTriggeredBy(e.target.value)}
                  className="input-dark" placeholder="e.g. John Smith" />
              </div>

              {schema.map((field) => (
                <div key={field.name}>
                  <label className="label-dark">
                    {field.name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                    {field.required && <span className="text-red-400 ml-0.5">*</span>}
                    <span className="text-gray-600 font-normal ml-1.5 text-xs">({field.type})</span>
                  </label>

                  {field.type === 'boolean' ? (
                    <label className="flex items-center gap-2 cursor-pointer mt-1">
                      <input type="checkbox" checked={!!formData[field.name]}
                        onChange={(e) => setField(field.name, e.target.checked)}
                        className="w-4 h-4 rounded accent-violet-500" />
                      <span className="text-sm text-gray-300">Yes</span>
                    </label>
                  ) : field.allowed_values?.length > 0 ? (
                    <select value={formData[field.name] || ''} onChange={(e) => setField(field.name, e.target.value)}
                      className={`input-dark ${formErrors[field.name] ? 'border-red-500' : ''}`}
                      style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <option value="" style={{ background: '#1e293b' }}>Select {field.name}…</option>
                      {field.allowed_values.map((v) => <option key={v} value={v} style={{ background: '#1e293b' }}>{v}</option>)}
                    </select>
                  ) : (
                    <input type={field.type === 'number' ? 'number' : 'text'}
                      value={formData[field.name] ?? ''} onChange={(e) => setField(field.name, e.target.value)}
                      placeholder={`Enter ${field.name}…`}
                      className={`input-dark ${formErrors[field.name] ? 'border-red-500' : ''}`} />
                  )}
                  {formErrors[field.name] && <p className="text-xs text-red-400 mt-1">{formErrors[field.name]
                  }</p>}
                </div>
              ))}

              <button onClick={handleSubmit} disabled={starting}
                className="w-full flex items-center justify-center gap-2 py-4
                  text-white font-bold text-base rounded-xl transition-all duration-200
                  disabled:opacity-60 mt-2"
                style={{
                  background: starting ? 'rgba(16,185,129,0.5)' : 'linear-gradient(135deg, #059669, #10b981)',
                  boxShadow: starting ? 'none' : '0 0 40px rgba(16,185,129,0.4)'
                }}>
                {starting ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Starting…
                  </>
                ) : (
                  <><Play size={18} /> Start Execution</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── SECTION 2 — Live Progress ── */}
        {section === 2 && execution && (
          <div>
            {/* Header */}
            <div className="text-center mb-7">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                style={{
                  background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(6,182,212,0.3))',
                  border: '1px solid rgba(139,92,246,0.4)',
                  boxShadow: '0 0 30px rgba(139,92,246,0.3)'
                }}>
                <span className="text-2xl">⚙️</span>
              </div>
              <h1 className="text-xl font-bold text-white mb-0.5">
                {execution.status === 'pending' ? 'Awaiting Approval' : 'Processing'}
              </h1>
              <p className="text-xs font-mono text-gray-600">
                {String(execution._id || execId).slice(-12)}
              </p>
            </div>

            {/* Status banner */}
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-5"
              style={{
                background: execution.status === 'pending'
                  ? 'rgba(251,191,36,0.08)' : 'rgba(139,92,246,0.08)',
                border: execution.status === 'pending'
                  ? '1px solid rgba(251,191,36,0.25)' : '1px solid rgba(139,92,246,0.25)'
              }}>
              <span className="w-3 h-3 border-2 rounded-full animate-spin shrink-0"
                style={{
                  borderColor: execution.status === 'pending'
                    ? 'rgba(251,191,36,0.3)' : 'rgba(139,92,246,0.3)',
                  borderTopColor: execution.status === 'pending' ? '#fbbf24' : '#7c3aed'
                }} />
              <span className="text-sm font-medium"
                style={{ color: execution.status === 'pending' ? '#fbbf24' : '#a78bfa' }}>
                {execution.status === 'pending'
                  ? `Waiting for ${requiredLabel} approval…`
                  : 'Running workflow steps…'}
              </span>
            </div>

            {/* Step timeline + right card layout */}
            <div className="flex gap-5 mb-5">
              {/* Left: Vertical timeline */}
              <div className="glass p-5 flex-1">
                <h2 className="text-xs font-semibold text-gray-500 uppercase
                  tracking-wider mb-4">
                  Progress
                </h2>
                <div className="space-y-0">
                  {allSteps.map((step, idx) => {
                    const stepIdStr   = String(step._id);
                    const isCompleted = completedStepIds.has(stepIdStr);
                    const isCurrent   = sameId(execution.current_step_id, step._id);
                    const isUpcoming  = !isCompleted && !isCurrent;
                    const isPending   = isCurrent && execution.status === 'pending';

                    return (
                      <div key={stepIdStr} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div
                            className="w-8 h-8 rounded-full flex items-center
                              justify-center shrink-0 border transition-all"
                            style={{
                              background: isCompleted
                                ? 'rgba(16,185,129,0.3)'
                                : isPending
                                  ? 'rgba(251,191,36,0.2)'
                                  : isCurrent
                                    ? 'rgba(139,92,246,0.3)'
                                    : 'rgba(255,255,255,0.03)',
                              borderColor: isCompleted
                                ? 'rgba(16,185,129,0.6)'
                                : isPending
                                  ? 'rgba(251,191,36,0.5)'
                                  : isCurrent
                                    ? 'rgba(139,92,246,0.6)'
                                    : 'rgba(255,255,255,0.1)',
                              boxShadow: isCurrent && !isCompleted
                                ? isPending
                                  ? '0 0 12px rgba(251,191,36,0.3)'
                                  : '0 0 12px rgba(139,92,246,0.4)'
                                : 'none',
                              animation: isCurrent && !isCompleted && !isPending
                                ? 'pulse 2s infinite' : 'none'
                            }}>
                            {isCompleted
                              ? <CheckCircle size={16} className="text-emerald-400" />
                              : isPending
                                ? <Clock size={13} className="text-amber-400" />
                                : isCurrent
                                  ? <Clock size={13} className="text-violet-400" />
                                  : <span className="w-2 h-2 rounded-full"
                                      style={{ background: 'rgba(255,255,255,0.15)' }} />}
                          </div>
                          {idx < allSteps.length - 1 && (
                            <div className="w-px h-7 mt-0.5"
                              style={{ background: isCompleted ? 'rgba(16,185,129,0.4)' : 'rgba(255,255,255,0.08)' }} />
                          )}
                        </div>
                        <div className="pb-5 flex-1 pt-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className={`text-sm font-medium ${isUpcoming ? 'text-gray-500' : 'text-white'}`}>
                              {step.name}
                            </p>
                            <span className={`badge-${step.step_type} text-xs`}>
                              {step.step_type}
                            </span>
                          </div>
                          <p className="text-xs mt-0.5"
                            style={{
                              color: isCompleted ? '#10b981'
                                : isPending ? '#fbbf24'
                                : isCurrent ? '#a78bfa'
                                : '#475569'
                            }}>
                            {isCompleted ? 'Completed'
                              : isPending ? `Awaiting ${requiredLabel}`
                              : isCurrent ? 'Processing…'
                              : 'Upcoming'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Current step info card */}
              {currentStep && !currentStepLoading && (
                <div className="w-44 shrink-0">
                  <div className="glass p-4 h-full flex flex-col gap-3">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Current Step
                    </p>
                    <div>
                      <p className="text-sm font-bold text-white leading-tight">
                        {currentStep.name}
                      </p>
                      <span className={`badge-${currentStep.step_type} mt-1.5 text-xs`}>
                        {currentStep.step_type}
                      </span>
                    </div>
                    <div className="mt-auto">
                      <span className={execution.status === 'pending' ? 'badge-pending' : 'badge-in_progress'}>
                        {execution.status === 'pending' ? 'Pending' : 'In Progress'}
                      </span>
                    </div>
                    {requiredRoles.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-gray-500">Required:</p>
                        {requiredRoles.map((r) => (
                          <span key={r}
                            className="block text-xs px-2 py-0.5 rounded-full text-center capitalize"
                            style={{
                              background: 'rgba(139,92,246,0.15)',
                              border: '1px solid rgba(139,92,246,0.3)',
                              color: '#c4b5fd'
                            }}>
                            {r}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Loading step details */}
            {execution.status === 'pending' && currentStepLoading && (
              <div className="glass p-5 mb-5 flex items-center gap-3 text-sm text-gray-400">
                <span className="w-4 h-4 border-2 border-violet-500/30 border-t-violet-500
                  rounded-full animate-spin shrink-0" />
                Loading approval details…
              </div>
            )}

            {/* ── APPROVAL PANEL ── */}
            {isApprovalPending && (
              <div className="rounded-2xl overflow-hidden mb-5"
                style={{
                  border: '1px solid rgba(251,191,36,0.3)',
                  boxShadow: '0 0 30px rgba(251,191,36,0.1)',
                  background: 'rgba(15,23,42,0.9)'
                }}>
                {/* Panel header */}
                <div className="flex items-start gap-3 p-5"
                  style={{
                    background: 'rgba(251,191,36,0.06)',
                    borderBottom: '1px solid rgba(251,191,36,0.15)'
                  }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)' }}>
                    <ShieldAlert size={20} className="text-amber-400" />
                  </div>
                  <div>
                    <h2 className="font-bold text-white text-base">Approval Required</h2>
                    <p className="text-sm text-gray-400 mt-0.5">
                      Step:{' '}
                      <span className="text-amber-300 font-medium">{currentStep?.name}</span>
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Required role:{' '}
                      <span className="text-amber-400 font-medium">{requiredLabel}</span>
                    </p>
                  </div>
                </div>

                {/* Form */}
                <div className="p-5 space-y-4">
                  {/* Name */}
                  <div>
                    <label className="label-dark">
                      Your Name <span className="text-red-400">*</span>
                    </label>
                    <input type="text" value={approverName}
                      onChange={(e) => setApproverName(e.target.value)}
                      placeholder="Enter your full name"
                      className="input-dark" />
                  </div>

                  {/* Role */}
                  <div>
                    <label className="label-dark">
                      Your Role <span className="text-red-400">*</span>
                    </label>
                    <select value={approverRole}
                      onChange={(e) => setApproverRole(e.target.value)}
                      className="input-dark"
                      style={{ background: 'rgba(255,255,255,0.05)' }}>
                      <option value="" style={{ background: '#1e293b' }}>
                        Select your role…
                      </option>
                      {availableRoles.map((r) => (
                        <option key={r.value} value={r.value}
                          style={{ background: '#1e293b' }}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    {requiredRoles.length > 0 && (
                      <p className="text-xs text-gray-600 mt-1">
                        Only permitted roles are shown.
                      </p>
                    )}
                  </div>

                  {/* Authorization feedback */}
                  {!approverRole ? (
                    <div className="flex items-center gap-2 p-3 rounded-xl text-sm text-gray-500"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                      <AlertCircle size={15} className="text-gray-600 shrink-0" />
                      Select your role above to continue.
                    </div>
                  ) : !roleIsAuthorized ? (
                    <div className="flex items-start gap-3 p-4 rounded-xl"
                      style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
                      <XCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-bold text-red-400">Access Denied</p>
                        <p className="text-sm text-red-400/70 mt-0.5">
                          Only <strong className="text-red-300">{requiredLabel}</strong> can
                          approve this step. Please select the correct role.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 p-3 rounded-xl mb-4"
                        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)' }}>
                        <CheckCircle size={15} className="text-emerald-400 shrink-0" />
                        <p className="text-sm text-emerald-300">
                          Authorized as{' '}
                          <strong className="capitalize">{approverRole}</strong>.
                        </p>
                      </div>

                      <div className="flex gap-3">
                        {/* Approve */}
                        <button
                          onClick={() => handleApprove('approve')}
                          disabled={approving || !approverName.trim()}
                          className="flex-1 flex items-center justify-center gap-2
                            py-3.5 rounded-xl font-bold text-sm text-white transition-all
                            disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            background: 'linear-gradient(135deg, #059669, #10b981)',
                            boxShadow: approving || !approverName.trim()
                              ? 'none' : '0 0 25px rgba(16,185,129,0.4)'
                          }}>
                          {approving
                            ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            : <CheckCircle size={16} />}
                          {approving ? 'Processing…' : 'Approve'}
                        </button>

                        {/* Reject */}
                        <button
                          onClick={() => handleApprove('reject')}
                          disabled={approving || !approverName.trim()}
                          className="flex-1 flex items-center justify-center gap-2
                            py-3.5 rounded-xl font-bold text-sm text-white transition-all
                            disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            background: 'linear-gradient(135deg, #b91c1c, #ef4444)',
                            boxShadow: approving || !approverName.trim()
                              ? 'none' : '0 0 25px rgba(239,68,68,0.35)'
                          }}>
                          <XCircle size={16} /> Reject
                        </button>
                      </div>

                      {!approverName.trim() && (
                        <p className="text-xs text-center mt-2" style={{ color: '#f59e0b' }}>
                          Enter your name above to enable the buttons.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <p className="text-xs text-center text-gray-700">
              Updates every 2 seconds.
            </p>
          </div>
        )}

        {/* ── SECTION 3 — Result + Logs ── */}
        {section === 3 && execution && (
          <div>
            {/* Banner */}
            <div className="flex items-center gap-4 p-5 rounded-2xl mb-7"
              style={{
                background: execution.status === 'completed'
                  ? 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(5,150,105,0.1))'
                  : execution.status === 'failed'
                    ? 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(185,28,28,0.1))'
                    : 'rgba(255,255,255,0.05)',
                border: execution.status === 'completed'
                  ? '1px solid rgba(16,185,129,0.3)'
                  : execution.status === 'failed'
                    ? '1px solid rgba(239,68,68,0.3)'
                    : '1px solid rgba(255,255,255,0.1)',
                boxShadow: execution.status === 'completed'
                  ? '0 0 30px rgba(16,185,129,0.15)'
                  : execution.status === 'failed'
                    ? '0 0 30px rgba(239,68,68,0.15)'
                    : 'none'
              }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: execution.status === 'completed'
                    ? 'rgba(16,185,129,0.2)' : execution.status === 'failed'
                      ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.05)'
                }}>
                {execution.status === 'completed'
                  ? <CheckCircle size={24} className="text-emerald-400" />
                  : execution.status === 'failed'
                    ? <XCircle size={24} className="text-red-400" />
                    : <AlertCircle size={24} className="text-gray-400" />}
              </div>
              <div>
                <p className="font-bold text-lg text-white capitalize">
                  Execution {execution.status}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {fmt(execution.started_at)} → {fmt(execution.ended_at)}
                </p>
              </div>
            </div>

            {/* Step logs */}
            <h2 className="text-sm font-semibold text-gray-400 uppercase
              tracking-wider mb-3">
              Step Logs
            </h2>
            {(!execution.logs || execution.logs.length === 0) ? (
              <p className="text-sm text-gray-600 italic mb-6">No step logs recorded.</p>
            ) : (
              <div className="space-y-3 mb-7">
                {execution.logs.map((log, i) => (
                  <LogCard key={i} log={log} />
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 flex-wrap">
              {execution.status === 'failed' && (
                <button onClick={handleRetry}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl
                    font-semibold text-sm text-white transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #c2410c, #f97316)',
                    boxShadow: '0 0 20px rgba(249,115,22,0.35)'
                  }}>
                  ↻ Retry
                </button>
              )}
              <button onClick={handleReset}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl
                  font-semibold text-sm text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
                  boxShadow: '0 0 20px rgba(59,130,246,0.35)'
                }}>
                <RotateCcw size={15} /> Run Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}