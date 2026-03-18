import { useState, useEffect, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import {
  Copy, CheckCircle, XCircle, ChevronLeft, ChevronRight,
  Download, Search, ChevronDown, ChevronUp,
  Clock, User, AlertCircle, Filter
} from 'lucide-react';
import { executions } from '../api/axios';
import Loader from '../components/Loader';

const LIMIT = 10;

function fmt(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString();
}

function calcDur(a, b) {
  if (!a) return '—';
  if (!b) return (
    <span className="text-xs font-medium" style={{ color: '#60a5fa' }}>In Progress</span>
  );
  const ms = new Date(b) - new Date(a);
  return ms < 60000 ? `${(ms / 1000).toFixed(1)}s` : `${(ms / 60000).toFixed(1)}m`;
}

const STATUS_STYLES = {
  completed:   { bg: 'rgba(16,185,129,0.15)',  border: 'rgba(16,185,129,0.3)',  color: '#34d399' },
  failed:      { bg: 'rgba(239,68,68,0.15)',   border: 'rgba(239,68,68,0.3)',   color: '#f87171' },
  canceled:    { bg: 'rgba(100,116,139,0.15)', border: 'rgba(100,116,139,0.3)', color: '#94a3b8' },
  pending:     { bg: 'rgba(251,191,36,0.15)',  border: 'rgba(251,191,36,0.3)',  color: '#fbbf24' },
  in_progress: { bg: 'rgba(99,102,241,0.15)',  border: 'rgba(99,102,241,0.3)',  color: '#818cf8' }
};

function StatusPill({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.canceled;
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full
      text-xs font-semibold"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
}

function StepLogCard({ log }) {
  const [open, setOpen] = useState(false);
  const d = (() => {
    if (!log.started_at || !log.ended_at) return null;
    const ms = new Date(log.ended_at) - new Date(log.started_at);
    return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
  })();

  const leftColor = log.status === 'completed' ? '#10b981'
    : log.status === 'rejected' || log.status === 'failed' ? '#ef4444' : '#f59e0b';

  return (
    <div className="rounded-xl overflow-hidden transition-all"
      style={{
        background: 'rgba(15,23,42,0.6)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderLeft: `3px solid ${leftColor}`
      }}>
      <button onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3
          hover:bg-white/5 transition-all text-left">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`badge-${log.step_type}`}>{log.step_type}</span>
          <span className="text-sm font-medium text-white">{log.step_name}</span>
          <StatusPill status={log.status} />
          {d && (
            <span className="flex items-center gap-1 text-xs text-gray-600">
              <Clock size={10} /> {d}
            </span>
          )}
        </div>
        {open
          ? <ChevronUp   size={13} className="text-gray-600 shrink-0" />
          : <ChevronDown size={13} className="text-gray-600 shrink-0" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3"
          style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="pt-3">
            {/* Rules evaluated */}
            {(log.evaluated_rules || []).length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-gray-600 uppercase
                  tracking-wider mb-1.5">
                  Rules
                </p>
                <div className="space-y-1">
                  {log.evaluated_rules.map((r, i) => (
                    <div key={i}
                      className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg"
                      style={{
                        background: r.result ? 'rgba(16,185,129,0.07)' : 'rgba(255,255,255,0.02)',
                        border: r.result ? '1px solid rgba(16,185,129,0.15)' : '1px solid rgba(255,255,255,0.04)'
                      }}>
                      {r.result
                        ? <CheckCircle size={11} className="text-emerald-400 shrink-0 mt-0.5" />
                        : <XCircle    size={11} className="text-gray-700 shrink-0 mt-0.5" />}
                      <code className="text-xs font-mono break-all"
                        style={{ color: '#67e8f9' }}>
                        {r.condition}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Next step */}
            {log.selected_next_step && (
              <div className="flex items-center gap-2 text-xs mb-2">
                <span className="text-gray-600">Next:</span>
                <span style={{ color: '#34d399' }}>{log.selected_next_step}</span>
              </div>
            )}

            {/* Notification */}
            {log.notification_message && (
              <div className="p-2.5 rounded-lg mb-2"
                style={{ background: 'rgba(6,182,212,0.07)', border: '1px solid rgba(6,182,212,0.15)' }}>
                <p className="text-xs font-semibold mb-1 uppercase tracking-wider"
                  style={{ color: '#22d3ee' }}>
                  Notification ({log.channel})
                </p>
                <p className="text-xs text-cyan-300">{log.notification_message}</p>
              </div>
            )}

            {/* Approver */}
            {log.approver_name && (
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-6 h-6 rounded-full flex items-center justify-center
                  text-xs font-bold shrink-0"
                  style={{ background: 'rgba(139,92,246,0.3)', color: '#c4b5fd' }}>
                  {log.approver_name.charAt(0).toUpperCase()}
                </div>
                <div className="text-xs">
                  <span className="text-gray-500">
                    {log.action === 'reject' ? 'Rejected' : 'Approved'} by{' '}
                  </span>
                  <span className="text-white font-medium">{log.approver_name}</span>
                  {log.approver_role && (
                    <span className="ml-1" style={{ color: '#a78bfa' }}>({log.approver_role})</span>
                  )}
                </div>
              </div>
            )}

            {/* Error */}
            {log.error_message && (
              <div className="flex items-start gap-1.5 p-2.5 rounded-lg mb-2"
                style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.15)' }}>
                <AlertCircle size={11} className="text-red-400 shrink-0 mt-0.5" />
                <p className="text-xs text-red-400">{log.error_message}</p>
              </div>
            )}

            {/* Timestamps */}
            <div className="flex gap-4 text-xs text-gray-700">
              <span>Started: {fmt(log.started_at)}</span>
              <span>Ended: {fmt(log.ended_at)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuditLog() {
  const [data,       setData]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(1);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [status,     setStatus]     = useState('');
  const [search,     setSearch]     = useState('');
  const [fromDate,   setFromDate]   = useState('');
  const [toDate,     setToDate]     = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [copiedId,   setCopiedId]   = useState(null);

  const fetchData = useCallback(async (pg, overrides = {}) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: LIMIT };
      const s  = overrides.status   !== undefined ? overrides.status   : status;
      const fd = overrides.fromDate !== undefined ? overrides.fromDate : fromDate;
      const td = overrides.toDate   !== undefined ? overrides.toDate   : toDate;
      if (s)  params.status = s;
      if (fd) params.from   = fd;
      if (td) params.to     = td;
      const res = await executions.getAll(params);
      setData(res.data.data        || []);
      setTotal(res.data.total      || 0);
      setTotalPages(res.data.pages || 1);
    } catch { toast.error('Failed to load audit log.'); }
    finally { setLoading(false); }
  }, [status, fromDate, toDate]);

  useEffect(() => { fetchData(1); }, []); // eslint-disable-line
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchData(1); }, 500);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line
  useEffect(() => { fetchData(page); }, [page]); // eslint-disable-line

  function clearFilters() {
    setStatus(''); setSearch(''); setFromDate(''); setToDate('');
    setPage(1); fetchData(1, { status: '', fromDate: '', toDate: '' });
  }

  function copyId(id) {
    navigator.clipboard.writeText(id).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleExport() {
    try {
      const res  = await executions.getAll({
        limit: 10000, page: 1,
        ...(status   ? { status }         : {}),
        ...(fromDate ? { from: fromDate }  : {}),
        ...(toDate   ? { to:   toDate }    : {})
      });
      const blob = new Blob(
        [JSON.stringify(res.data.data, null, 2)],
        { type: 'application/json' }
      );
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `audit-log-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported successfully.');
    } catch { toast.error('Export failed.'); }
  }

  const from       = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to         = Math.min(page * LIMIT, total);
  const hasFilters = !!(status || search || fromDate || toDate);

  const pageBg    = { background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' };
  const toastOpts = { style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' } };

  return (
    <div className="min-h-screen pt-16" style={pageBg}>
      <Toaster position="top-right" toastOptions={toastOpts} />

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-7 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Audit Log</h1>
            <p className="text-gray-400 text-sm">
              Complete history of all workflow executions
            </p>
          </div>
          <button onClick={handleExport} className="btn-primary"
            style={{ boxShadow: '0 0 25px rgba(139,92,246,0.35)' }}>
            <Download size={15} /> Export JSON
          </button>
        </div>

        {/* Filter bar */}
        <div className="glass p-5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Filter size={14} className="text-gray-500" />
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Filters
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="label-xs-dark">Status</label>
              <select value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); fetchData(1, { status: e.target.value }); }}
                className="input-sm-dark"
                style={{ background: 'rgba(255,255,255,0.05)' }}>
                <option value=""            style={{ background: '#1e293b' }}>All Status</option>
                <option value="pending"     style={{ background: '#1e293b' }}>Pending</option>
                <option value="in_progress" style={{ background: '#1e293b' }}>In Progress</option>
                <option value="completed"   style={{ background: '#1e293b' }}>Completed</option>
                <option value="failed"      style={{ background: '#1e293b' }}>Failed</option>
                <option value="canceled"    style={{ background: '#1e293b' }}>Canceled</option>
              </select>
            </div>
            <div>
              <label className="label-xs-dark">Search</label>
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2
                  -translate-y-1/2 text-gray-600" />
                <input type="text" value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Workflow…"
                  className="input-sm-dark pl-8" />
              </div>
            </div>
            <div>
              <label className="label-xs-dark">From Date</label>
              <input type="date" value={fromDate}
                onChange={(e) => { setFromDate(e.target.value); setPage(1); fetchData(1, { fromDate: e.target.value }); }}
                className="input-sm-dark"
                style={{ colorScheme: 'dark' }} />
            </div>
            <div>
              <label className="label-xs-dark">To Date</label>
              <input type="date" value={toDate}
                onChange={(e) => { setToDate(e.target.value); setPage(1); fetchData(1, { toDate: e.target.value }); }}
                className="input-sm-dark"
                style={{ colorScheme: 'dark' }} />
            </div>
          </div>
          {hasFilters && (
            <div className="mt-3 flex justify-end">
              <button onClick={clearFilters}
                className="text-xs text-gray-500 hover:text-red-400 transition-colors
                  underline underline-offset-2">
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="glass overflow-hidden mb-5">
          {loading ? (
            <div className="py-16"><Loader /></div>
          ) : data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.2)' }}>
                <Search size={28} className="text-violet-500" />
              </div>
              <p className="text-gray-400">No executions found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(30,27,75,0.5)'
                  }}>
                    {['Execution ID', 'Workflow', 'Version', 'Status',
                      'Triggered By', 'Started At', 'Duration', 'Logs'].map((h) => (
                      <th key={h}
                        className="px-5 py-3.5 text-left text-xs font-semibold
                          uppercase tracking-wider text-gray-500 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((row, idx) => (
                    <>
                      <tr
                        key={row._id}
                        style={{
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                          background:   idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)'; }}
                      >
                        {/* ID */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <code className="text-xs font-mono"
                              style={{ color: '#67e8f9' }}>
                              …{String(row._id).slice(-8)}
                            </code>
                            <button
                              onClick={() => copyId(row._id)}
                              className="p-0.5 rounded transition-all"
                              style={{ color: copiedId === row._id ? '#10b981' : '#475569' }}
                              title="Copy ID">
                              {copiedId === row._id
                                ? <CheckCircle size={11} />
                                : <Copy       size={11} />}
                            </button>
                          </div>
                        </td>

                        {/* Workflow */}
                        <td className="px-5 py-3.5 font-medium text-white whitespace-nowrap">
                          {row.Workflow?.name || '—'}
                        </td>

                        {/* Version */}
                        <td className="px-5 py-3.5">
                          <span className="text-xs font-mono px-2 py-0.5 rounded-full"
                            style={{
                              background: 'rgba(139,92,246,0.15)',
                              border: '1px solid rgba(139,92,246,0.25)',
                              color: '#c4b5fd'
                            }}>
                            v{row.workflow_version}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5">
                          <StatusPill status={row.status} />
                        </td>

                        {/* Triggered by */}
                        <td className="px-5 py-3.5">
                          {row.triggered_by
                            ? <span className="flex items-center gap-1.5 text-xs text-gray-300">
                                <div className="w-5 h-5 rounded-full flex items-center
                                  justify-center text-xs font-bold shrink-0"
                                  style={{ background: 'rgba(139,92,246,0.25)', color: '#c4b5fd' }}>
                                  {row.triggered_by.charAt(0).toUpperCase()}
                                </div>
                                {row.triggered_by}
                              </span>
                            : <span className="text-xs italic text-gray-600">Anonymous</span>}
                        </td>

                        {/* Started at */}
                        <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">
                          {fmt(row.started_at)}
                        </td>

                        {/* Duration */}
                        <td className="px-5 py-3.5 text-xs text-gray-400">
                          {calcDur(row.started_at, row.ended_at)}
                        </td>

                        {/* Expand */}
                        <td className="px-5 py-3.5">
                          <button
                            onClick={() => setExpandedId((prev) =>
                              prev === row._id ? null : row._id
                            )}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs
                              rounded-lg font-medium transition-all whitespace-nowrap"
                            style={{
                              background: expandedId === row._id
                                ? 'rgba(139,92,246,0.25)' : 'rgba(139,92,246,0.1)',
                              border: '1px solid rgba(139,92,246,0.3)',
                              color: '#c4b5fd'
                            }}>
                            {expandedId === row._id
                              ? <><ChevronUp   size={11} /> Hide</>
                              : <><ChevronDown size={11} /> View</>}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded logs row */}
                      {expandedId === row._id && (
                        <tr key={`${row._id}-logs`}>
                          <td colSpan={8} className="px-5 py-4"
                            style={{
                              background: 'rgba(139,92,246,0.04)',
                              borderBottom: '1px solid rgba(255,255,255,0.06)'
                            }}>
                            {(!row.logs || row.logs.length === 0) ? (
                              <p className="text-sm text-gray-600 italic py-2">
                                No step logs recorded.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {row.logs.map((log, i) => (
                                  <StepLogCard key={i} log={log} />
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-gray-500">
              Showing{' '}
              <span className="text-white font-medium">{from}</span>–
              <span className="text-white font-medium">{to}</span> of{' '}
              <span className="text-white font-medium">{total}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-2 rounded-xl text-gray-400 hover:text-white
                  transition-all disabled:opacity-30"
                style={{ border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)' }}>
                <ChevronLeft size={15} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button key={pg} onClick={() => setPage(pg)}
                  className="w-9 h-9 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background:  pg === page ? 'linear-gradient(135deg, #7c3aed, #06b6d4)' : 'rgba(255,255,255,0.04)',
                    color:       pg === page ? '#fff' : '#64748b',
                    border:      pg === page ? 'none' : '1px solid rgba(255,255,255,0.08)',
                    boxShadow:   pg === page ? '0 0 20px rgba(139,92,246,0.4)' : 'none'
                  }}>
                  {pg}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="p-2 rounded-xl text-gray-400 hover:text-white
                  transition-all disabled:opacity-30"
                style={{ border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)' }}>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}