import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Plus, Pencil, Play, Trash2,
  ChevronLeft, ChevronRight, Search,
  GitBranch, Layers, CheckCircle, XCircle
} from 'lucide-react';
import Modal  from '../components/Modal';
import Loader from '../components/Loader';
import { workflows } from '../api/axios';

const LIMIT = 10;

export default function WorkflowList() {
  const navigate = useNavigate();

  const [data,         setData]         = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page,         setPage]         = useState(1);
  const [total,        setTotal]        = useState(0);
  const [totalPages,   setTotalPages]   = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting,     setDeleting]     = useState(false);

  const fetchData = useCallback(async (q, status, pg) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: LIMIT };
      if (q)      params.search = q;
      if (status) params.status = status;
      const res = await workflows.getAll(params);
      setData(res.data.data || []);
      setTotal(res.data.total || 0);
      setTotalPages(res.data.pages || 1);
    } catch {
      toast.error('Failed to load workflows.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { setPage(1); fetchData(search, statusFilter, 1); }, 450);
    return () => clearTimeout(t);
  }, [search, statusFilter, fetchData]);

  useEffect(() => { fetchData(search, statusFilter, page); }, [page]); // eslint-disable-line

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await workflows.remove(deleteTarget._id);
      toast.success(`"${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      fetchData(search, statusFilter, page);
    } catch {
      toast.error('Failed to delete workflow.');
    } finally {
      setDeleting(false);
    }
  }

  const activeCount   = data.filter((w) => w.is_active).length;
  const inactiveCount = data.filter((w) => !w.is_active).length;
  const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to   = Math.min(page * LIMIT, total);

  return (
    <div
      className="min-h-screen pt-16"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}
    >
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid rgba(255,255,255,0.1)' }
        }}
      />

      <div className="max-w-7xl mx-auto px-6 py-8">

        {/* Page header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Workflows</h1>
            <p className="text-gray-400 text-sm">
              Design, manage and execute your automation workflows
            </p>
          </div>
          <button
            onClick={() => navigate('/workflows/new')}
            className="btn-primary"
            style={{ boxShadow: '0 0 30px rgba(139,92,246,0.4)' }}
          >
            <Plus size={16} /> New Workflow
          </button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Total',    value: total,        icon: Layers,       color: '#a78bfa' },
            { label: 'Active',   value: activeCount,  icon: CheckCircle,  color: '#34d399' },
            { label: 'Inactive', value: inactiveCount,icon: XCircle,      color: '#94a3b8' }
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="glass p-4 flex items-center gap-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${color}20`, border: `1px solid ${color}30` }}
              >
                <Icon size={18} style={{ color }} />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-xs text-gray-400">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="glass p-4 mb-6 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3.5 top-1/2
              -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search workflows…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-dark pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="input-dark min-w-[140px]"
            style={{ width: 'auto' }}
          >
            <option value="" style={{ background: '#1e293b' }}>All Status</option>
            <option value="active" style={{ background: '#1e293b' }}>Active</option>
            <option value="inactive" style={{ background: '#1e293b' }}>Inactive</option>
          </select>
        </div>

        {/* Workflow cards */}
        {loading ? (
          <Loader size="lg" />
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(6,182,212,0.2))',
                border: '1px solid rgba(139,92,246,0.3)'
              }}
            >
              <GitBranch size={36} className="text-violet-400" />
            </div>
            <p className="text-white font-semibold text-lg">No workflows yet</p>
            <p className="text-gray-400 text-sm">Create your first workflow to get started</p>
            <button onClick={() => navigate('/workflows/new')} className="btn-primary mt-2">
              <Plus size={16} /> Create Workflow
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
            {data.map((wf) => (
              <div
                key={wf._id}
                className="group relative rounded-2xl overflow-hidden transition-all
                  duration-300 hover:-translate-y-1"
                style={{
                  background: 'rgba(15,23,42,0.8)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  boxShadow: '0 4px 24px rgba(0,0,0,0.4)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 8px 40px rgba(139,92,246,0.25), 0 4px 24px rgba(0,0,0,0.4)';
                  e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.4)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)';
                }}
              >
                {/* Top gradient bar */}
                <div
                  className="h-1 w-full"
                  style={{ background: 'linear-gradient(to right, #7c3aed, #06b6d4)' }}
                />

                <div className="p-5">
                  {/* Icon + name */}
                  <div className="flex items-start gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'linear-gradient(135deg, rgba(139,92,246,0.3), rgba(6,182,212,0.3))',
                        border: '1px solid rgba(139,92,246,0.3)'
                      }}
                    >
                      <GitBranch size={18} className="text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-white text-base truncate">{wf.name}</h3>
                      {wf.description && (
                        <p className="text-gray-400 text-xs mt-0.5 line-clamp-1">
                          {wf.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2 flex-wrap mb-4">
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-mono"
                      style={{
                        background: 'rgba(139,92,246,0.15)',
                        border: '1px solid rgba(139,92,246,0.3)',
                        color: '#c4b5fd'
                      }}
                    >
                      v{wf.version}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full"
                      style={{
                        background: 'rgba(6,182,212,0.15)',
                        border: '1px solid rgba(6,182,212,0.3)',
                        color: '#67e8f9'
                      }}
                    >
                      {wf.step_count ?? 0} steps
                    </span>
                    <span className={wf.is_active ? 'badge-active' : 'badge-inactive'}>
                      {wf.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* ID */}
                  <p className="text-xs font-mono text-gray-600 mb-4">
                    #{String(wf._id).slice(-8)}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/execute/${wf._id}`)}
                      className="flex-1 btn-success text-xs py-2"
                    >
                      <Play size={13} /> Execute
                    </button>
                    <button
                      onClick={() => navigate(`/workflows/${wf._id}/edit`)}
                      className="btn-outline-purple px-3 py-2"
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(wf)}
                      className="btn-outline-red px-3 py-2"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && total > 0 && (
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-sm text-gray-400">
              Showing <span className="text-white font-medium">{from}</span>–
              <span className="text-white font-medium">{to}</span> of{' '}
              <span className="text-white font-medium">{total}</span>
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="btn-outline p-2 disabled:opacity-30"
              >
                <ChevronLeft size={15} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  onClick={() => setPage(pg)}
                  className="w-9 h-9 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background:  pg === page ? 'linear-gradient(135deg, #7c3aed, #06b6d4)' : 'rgba(255,255,255,0.05)',
                    color:       pg === page ? '#fff' : '#94a3b8',
                    border:      pg === page ? 'none' : '1px solid rgba(255,255,255,0.1)',
                    boxShadow:   pg === page ? '0 0 20px rgba(139,92,246,0.4)' : 'none'
                  }}
                >
                  {pg}
                </button>
              ))}
              <button
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="btn-outline p-2 disabled:opacity-30"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)}
        title="Delete Workflow" size="sm">
        <p className="text-sm text-gray-300 mb-6">
          Delete{' '}
          <span className="font-semibold text-white">"{deleteTarget?.name}"</span>?
          This removes all steps, rules, and executions permanently.
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteTarget(null)} className="btn-outline">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  );
}