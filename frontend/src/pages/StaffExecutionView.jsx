import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  ArrowLeft, CheckCircle, XCircle, Clock,
  AlertCircle, User, ChevronDown, ChevronUp,
  RefreshCw, XOctagon
} from 'lucide-react';
import { executions } from '../api/axios';
import { useAuth }    from '../context/AuthContext';
import Loader         from '../components/Loader';

const TERMINAL = ['completed', 'failed', 'canceled'];

function StatusBadge({ status }) {
  const map = {
    completed:   'badge-completed',
    failed:      'badge-failed',
    canceled:    'badge-canceled',
    pending:     'badge-pending',
    in_progress: 'badge-task',
    approved:    'badge-completed',
    rejected:    'badge-failed'
  };
  return <span className={map[status] || 'badge-inactive'}>{status?.replace(/_/g, ' ')}</span>;
}

function fmt(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString();
}

function calcDur(a, b) {
  if (!a || !b) return null;
  const ms = new Date(b) - new Date(a);
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

function LogCard({ log }) {
  const [open, setOpen] = useState(false);
  const dur = calcDur(log.started_at, log.ended_at);
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <button onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4
          hover:bg-gray-50 transition-colors text-left">
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`badge-${log.step_type}`}>{log.step_type}</span>
          <span className="font-medium text-gray-800">{log.step_name}</span>
          <StatusBadge status={log.status} />
          {dur && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Clock size={11} /> {dur}
            </span>
          )}
        </div>
        {open ? <ChevronUp size={16} className="text-gray-400 shrink-0" />
               : <ChevronDown size={16} className="text-gray-400 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-4">
          {(log.evaluated_rules || []).length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Rules Evaluated</p>
              <div className="space-y-1.5">
                {log.evaluated_rules.map((r, i) => (
                  <div key={i} className={`flex items-start gap-2 px-3 py-2 rounded-lg text-sm
                    ${r.result ? 'bg-green-50 border border-green-100' : 'bg-gray-50 border border-gray-100'}`}>
                    {r.result
                      ? <CheckCircle size={14} className="text-green-500 shrink-0 mt-0.5" />
                      : <XCircle    size={14} className="text-gray-300 shrink-0 mt-0.5" />}
                    <code className="text-xs font-mono text-gray-700 break-all">{r.condition}</code>
                  </div>
                ))}
              </div>
            </div>
          )}
          {log.selected_next_step && (
            <div className="text-sm">
              <span className="text-gray-400">Next Step: </span>
              <span className="font-medium">{log.selected_next_step}</span>
            </div>
          )}
          {log.notification_sent_to && (
            <div className="text-sm">
              <span className="text-gray-400">Notification sent to: </span>
              <span className="font-medium capitalize">{log.notification_sent_to}</span>
            </div>
          )}
          {log.approver_name && (
            <div className="flex items-center gap-2 text-sm">
              <User size={14} className="text-gray-400" />
              <span className="text-gray-500">Approved by:</span>
              <span className="font-medium">{log.approver_name}</span>
              <span className="text-gray-400">({log.approver_role})</span>
            </div>
          )}
          {log.error_message && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100
              rounded-lg text-sm text-red-700">
              <AlertCircle size={14} className="shrink-0 mt-0.5 text-red-500" />
              {log.error_message}
            </div>
          )}
          <div className="flex gap-6 text-xs text-gray-400">
            <span>Started: {fmt(log.started_at)}</span>
            <span>Ended: {fmt(log.ended_at)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StaffExecutionView() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [execution,    setExecution]    = useState(null);
  const [currentStep,  setCurrentStep]  = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [approving,    setApproving]    = useState(false);
  const [approverId,   setApproverId]   = useState('');
  const pollRef = useRef(null);

  const loadExecution = useCallback(async () => {
    try {
      const res = await executions.getById(id);
      setExecution(res.data);
      return res.data;
    } catch { toast.error('Failed to load execution.'); return null; }
  }, [id]);

  useEffect(() => {
    loadExecution().then((exec) => {
      setLoading(false);
      if (exec && !TERMINAL.includes(exec.status) && exec.status !== 'pending') {
        pollRef.current = setInterval(async () => {
          const fresh = await loadExecution();
          if (fresh && (TERMINAL.includes(fresh.status) || fresh.status === 'pending')) {
            clearInterval(pollRef.current);
          }
        }, 3000);
      }
    });
    return () => clearInterval(pollRef.current);
  }, [loadExecution]);

  // Load current step info
  useEffect(() => {
    if (!execution?.current_step_id) { setCurrentStep(null); return; }
    import('../api/axios').then(({ steps: stepsApi }) => {
      stepsApi.getById(execution.current_step_id)
        .then((r) => setCurrentStep(r.data))
        .catch(() => setCurrentStep(null));
    });
  }, [execution?.current_step_id]);

  async function handleApprove(action) {
    if (!approverId.trim()) { toast.error('Approver ID is required.'); return; }
    setApproving(true);
    clearInterval(pollRef.current);
    try {
      await executions.approve(execution.id, { action, approver_id: approverId.trim() });
      toast.success(action === 'approve' ? 'Step approved.' : 'Step rejected.');
      const fresh = await loadExecution();
      if (fresh && !TERMINAL.includes(fresh.status) && fresh.status !== 'pending') {
        pollRef.current = setInterval(async () => {
          const f2 = await loadExecution();
          if (f2 && (TERMINAL.includes(f2.status) || f2.status === 'pending')) {
            clearInterval(pollRef.current);
          }
        }, 3000);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed.');
    } finally {
      setApproving(false);
    }
  }

  async function handleCancel() {
    try {
      await executions.cancel(execution.id);
      toast.success('Execution canceled.');
      await loadExecution();
    } catch { toast.error('Failed to cancel.'); }
  }

  async function handleRetry() {
    try {
      await executions.retry(execution.id);
      toast.success('Retrying execution.');
      const fresh = await loadExecution();
      if (fresh && !TERMINAL.includes(fresh.status)) {
        pollRef.current = setInterval(async () => {
          const f2 = await loadExecution();
          if (f2 && TERMINAL.includes(f2.status)) clearInterval(pollRef.current);
        }, 3000);
      }
    } catch (err) { toast.error(err.response?.data?.error || 'Retry failed.'); }
  }

  const canApprove = execution?.status === 'pending' &&
    currentStep?.step_type === 'approval' &&
    (currentStep?.allowed_roles || []).includes(user?.role);

  const approvalRoles = currentStep?.allowed_roles || [];

  if (loading) return <Loader fullScreen />;
  if (!execution) return (
    <div className="p-6 text-center text-gray-500">Execution not found.</div>
  );

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-gray-900">
              {execution.Workflow?.name || 'Execution'}
            </h1>
            <span className={`badge-${execution.status}`}>{execution.status?.replace(/_/g, ' ')}</span>
          </div>
          <p className="text-xs font-mono text-gray-400 mt-0.5">{execution.id}</p>
        </div>
        <div className="flex gap-2">
          {execution.status === 'failed' && (
            <button onClick={handleRetry}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-orange-500
                hover:bg-orange-600 text-white rounded-lg font-medium">
              <RefreshCw size={14} /> Retry
            </button>
          )}
          {['in_progress', 'pending'].includes(execution.status) && (
            <button onClick={handleCancel}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-red-200
                text-red-600 hover:bg-red-50 rounded-lg font-medium">
              <XOctagon size={14} /> Cancel
            </button>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Submitted By', value: execution.submitted_by || '—' },
          { label: 'Started',      value: fmt(execution.started_at) },
          { label: 'Ended',        value: fmt(execution.ended_at) },
          { label: 'Version',      value: `v${execution.workflow_version}` }
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-1">{label}</p>
            <p className="text-sm font-semibold text-gray-800 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Input data */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 mb-5">
        <h2 className="font-semibold text-gray-800 mb-3">Input Data</h2>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(execution.data || {}).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-sm">
              <span className="text-gray-500 font-medium min-w-[100px]">{k}:</span>
              <span className="text-gray-800 font-semibold">{String(v)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Approval panel */}
      {execution.status === 'pending' && (
        <div className={`rounded-xl border-2 p-5 mb-5 shadow-sm
          ${canApprove ? 'bg-yellow-50 border-yellow-300' : 'bg-gray-50 border-gray-200'}`}>
          <h2 className="font-semibold text-gray-800 mb-2">
            Approval Required — {currentStep?.name}
          </h2>
          {canApprove ? (
            <div>
              <p className="text-sm text-yellow-700 mb-4">
                This step requires your approval as a <strong>{user?.role}</strong>.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <input type="text" value={approverId}
                  onChange={(e) => setApproverId(e.target.value)}
                  placeholder={`Your ID (e.g. ${user?.id?.slice(0, 8)}…)`}
                  className="flex-1 px-3 py-2.5 text-sm border border-gray-200 rounded-lg
                    focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <button onClick={() => handleApprove('approve')} disabled={approving}
                  className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-green-600
                    hover:bg-green-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60">
                  {approving ? <span className="w-4 h-4 border-2 border-white border-t-transparent
                    rounded-full animate-spin" /> : <CheckCircle size={15} />}
                  Approve
                </button>
                <button onClick={() => handleApprove('reject')} disabled={approving}
                  className="flex items-center justify-center gap-1.5 px-5 py-2.5 bg-red-600
                    hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60">
                  <XCircle size={15} /> Reject
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-600">
              This step requires approval from:{' '}
              <strong>{approvalRoles.length > 0 ? approvalRoles.join(' or ') : 'authorized staff'}</strong>.
              Your role (<strong>{user?.role}</strong>) does not have permission to approve this step.
            </p>
          )}
        </div>
      )}

      {/* Step logs */}
      <h2 className="font-semibold text-gray-800 mb-3">Step Logs</h2>
      {(!execution.logs || execution.logs.length === 0) ? (
        <p className="text-sm text-gray-400 italic">No logs yet.</p>
      ) : (
        <div className="space-y-3">
          {execution.logs.map((log, i) => <LogCard key={i} log={log} />)}
        </div>
      )}
    </div>
  );
}