import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GitBranch, Clock, CheckCircle, XCircle,
  AlertCircle, ArrowRight, Users, BarChart2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { executions, workflows } from '../api/axios';
import Loader from '../components/Loader';

const ROLE_COLORS = {
  manager: 'bg-blue-100 text-blue-700 border-blue-200',
  hr:      'bg-purple-100 text-purple-700 border-purple-200',
  finance: 'bg-green-100 text-green-700 border-green-200',
  ceo:     'bg-orange-100 text-orange-700 border-orange-200',
  admin:   'bg-red-100 text-red-700 border-red-200'
};

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function fmt(dt) {
  if (!dt) return '—';
  return new Date(dt).toLocaleString();
}

function StatusBadge({ status }) {
  const map = {
    completed:   'badge-completed',
    failed:      'badge-failed',
    canceled:    'badge-canceled',
    pending:     'badge-pending',
    in_progress: 'badge-task'
  };
  return (
    <span className={map[status] || 'badge-inactive'}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats,       setStats]       = useState(null);
  const [myApprovals, setMyApprovals] = useState([]);
  const [recent,      setRecent]      = useState([]);
  const [wfCount,     setWfCount]     = useState(0);
  const [loading,     setLoading]     = useState(true);
  const [approvingId, setApprovingId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [statsRes, approvalsRes, exRes, wfRes] = await Promise.all([
          executions.getStats(),
          executions.getMyApprovals(),
          executions.getAll({ limit: 5 }),
          workflows.getAll({ limit: 1 })
        ]);
        setStats(statsRes.data);
        setMyApprovals(approvalsRes.data || []);
        setRecent(exRes.data.data || []);
        setWfCount(wfRes.data.total || 0);
      } catch {
        toast.error('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleApprove(execId, action) {
    setApprovingId(execId + action);
    try {
      await executions.approve(execId, { action, approver_id: user.id });
      toast.success(action === 'approve' ? 'Approved!' : 'Rejected.');
      const res = await executions.getMyApprovals();
      setMyApprovals(res.data || []);
      const statsRes = await executions.getStats();
      setStats(statsRes.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed.');
    } finally {
      setApprovingId(null);
    }
  }

  if (loading) return <Loader fullScreen />;

  const roleColor = ROLE_COLORS[user?.role] || 'bg-gray-100 text-gray-700 border-gray-200';

  const statCards = [
    { label: 'Total Workflows',    value: wfCount,            icon: GitBranch,    color: 'text-blue-600',   bg: 'bg-blue-50'   },
    { label: 'My Pending Approvals', value: myApprovals.length, icon: Clock,       color: 'text-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Completed',          value: stats?.completed || 0, icon: CheckCircle, color: 'text-green-600',  bg: 'bg-green-50'  },
    { label: 'Failed',             value: stats?.failed || 0,  icon: XCircle,      color: 'text-red-600',    bg: 'bg-red-50'    }
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-gray-900">
              {greeting()}, {user?.name?.split(' ')[0]}!
            </h1>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${roleColor} capitalize`}>
              {user?.role}
            </span>
          </div>
          <p className="text-gray-500 text-sm">{user?.department} · {user?.email}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/workflows')}
            className="flex items-center gap-1.5 px-4 py-2 text-sm border border-gray-200
              rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">
            <GitBranch size={15} /> Workflows
          </button>
          {user?.role === 'admin' && (
            <button onClick={() => navigate('/admin')}
              className="flex items-center gap-1.5 px-4 py-2 text-sm bg-blue-600
                hover:bg-blue-700 rounded-lg text-white transition-colors">
              <Users size={15} /> Admin
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label}
            className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">{label}</span>
              <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center`}>
                <Icon size={18} className={color} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
          </div>
        ))}
      </div>

      {/* My Pending Approvals */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-yellow-500" />
            <h2 className="font-semibold text-gray-800">My Pending Approvals</h2>
            {myApprovals.length > 0 && (
              <span className="bg-yellow-100 text-yellow-700 text-xs font-bold
                px-2 py-0.5 rounded-full">
                {myApprovals.length}
              </span>
            )}
          </div>
          <button onClick={() => navigate('/audit')}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View All <ArrowRight size={14} />
          </button>
        </div>

        {myApprovals.length === 0 ? (
          <div className="py-12 text-center text-gray-400">
            <CheckCircle size={32} className="mx-auto mb-2 text-gray-200" />
            <p className="text-sm">No pending approvals — you're all caught up!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Workflow', 'Submitted By', 'Current Step', 'Submitted At', 'Actions'].map((h) => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold
                      text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {myApprovals.map((ex) => (
                  <tr key={ex.id}
                    className="border-b border-gray-50 hover:bg-yellow-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/executions/${ex.id}`)}>
                    <td className="px-5 py-3 font-medium text-gray-800">
                      {ex.Workflow?.name || '—'}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{ex.submitted_by || '—'}</td>
                    <td className="px-5 py-3">
                      <span className="text-xs bg-yellow-100 text-yellow-700
                        px-2 py-0.5 rounded-full font-medium">
                        {ex.currentStep?.name || '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-500 text-xs whitespace-nowrap">
                      {fmt(ex.created_at)}
                    </td>
                    <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(ex.id, 'approve')}
                          disabled={!!approvingId}
                          className="px-3 py-1.5 text-xs bg-green-600 hover:bg-green-700
                            text-white rounded-lg font-medium transition-colors disabled:opacity-50">
                          {approvingId === ex.id + 'approve' ? '…' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleApprove(ex.id, 'reject')}
                          disabled={!!approvingId}
                          className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-700
                            text-white rounded-lg font-medium transition-colors disabled:opacity-50">
                          {approvingId === ex.id + 'reject' ? '…' : 'Reject'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <BarChart2 size={18} className="text-blue-500" />
            <h2 className="font-semibold text-gray-800">Recent Executions</h2>
          </div>
          <button onClick={() => navigate('/audit')}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1">
            View All <ArrowRight size={14} />
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="py-10 text-center text-gray-400 text-sm">No executions yet.</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recent.map((ex) => (
              <div key={ex.id}
                onClick={() => navigate(`/executions/${ex.id}`)}
                className="flex items-center justify-between px-6 py-3
                  hover:bg-gray-50 cursor-pointer transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-800">{ex.Workflow?.name}</p>
                  <p className="text-xs text-gray-400">{ex.submitted_by} · {fmt(ex.started_at)}</p>
                </div>
                <StatusBadge status={ex.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}