import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Plus, Users, Mail, Building } from 'lucide-react';
import { auth } from '../api/axios';
import Modal from '../components/Modal';
import Loader from '../components/Loader';

const ROLE_COLORS = {
  manager: 'bg-blue-100 text-blue-700',
  hr:      'bg-purple-100 text-purple-700',
  finance: 'bg-green-100 text-green-700',
  ceo:     'bg-orange-100 text-orange-700',
  admin:   'bg-red-100 text-red-700'
};

export default function AdminPage() {
  const [users,    setUsers]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [form,     setForm]     = useState({
    name: '', email: '', password: '', role: 'manager', department: ''
  });

  async function load() {
    setLoading(true);
    try {
      const res = await auth.getUsers();
      setUsers(res.data);
    } catch { toast.error('Failed to load users.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate() {
    const { name, email, password, role } = form;
    if (!name || !email || !password || !role) {
      toast.error('All required fields must be filled.'); return;
    }
    setSaving(true);
    try {
      await auth.createUser(form);
      toast.success('User created successfully.');
      setModal(false);
      setForm({ name: '', email: '', password: '', role: 'manager', department: '' });
      await load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create user.');
    } finally { setSaving(false); }
  }

  // Role stats
  const roleCounts = users.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1; return acc;
  }, {});

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <Toaster position="top-right" />

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage staff users and permissions</p>
        </div>
        <button onClick={() => setModal(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white
            px-4 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors">
          <Plus size={16} /> New Staff User
        </button>
      </div>

      {/* Role stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
        {['manager', 'hr', 'finance', 'ceo', 'admin'].map((role) => (
          <div key={role}
            className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm text-center">
            <p className={`text-xs font-semibold px-2 py-0.5 rounded-full inline-block
              mb-2 capitalize ${ROLE_COLORS[role]}`}>{role}</p>
            <p className="text-2xl font-bold text-gray-900">{roleCounts[role] || 0}</p>
          </div>
        ))}
      </div>

      {/* Users table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? <div className="py-12"><Loader /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Name', 'Email', 'Role', 'Department', 'Status', 'Last Login'].map((h) => (
                    <th key={h} className="px-5 py-3 text-left text-xs font-semibold
                      text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => (
                  <tr key={u.id}
                    className={`border-b border-gray-100 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center
                          justify-center text-blue-700 font-bold text-xs shrink-0">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-800">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize
                        ${ROLE_COLORS[u.role] || 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{u.department || '—'}</td>
                    <td className="px-5 py-3">
                      <span className={u.is_active ? 'badge-active' : 'badge-inactive'}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-400">
                      {u.last_login ? new Date(u.last_login).toLocaleString() : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create user modal */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title="Create Staff User" size="md">
        <div className="space-y-4">
          <div>
            <label className="label-sm">Full Name *</label>
            <input type="text" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field" placeholder="John Smith" />
          </div>
          <div>
            <label className="label-sm">Email *</label>
            <div className="relative">
              <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field pl-9" placeholder="john@company.com" />
            </div>
          </div>
          <div>
            <label className="label-sm">Password *</label>
            <input type="password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field" placeholder="Min 6 characters" />
          </div>
          <div>
            <label className="label-sm">Role *</label>
            <select value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="input-field">
              {['manager', 'hr', 'finance', 'ceo', 'admin'].map((r) => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-sm">Department</label>
            <div className="relative">
              <Building size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-field pl-9" placeholder="e.g. Finance" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setModal(false)}
              className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleCreate} disabled={saving}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white
                rounded-lg disabled:opacity-60">
              {saving ? 'Creating…' : 'Create User'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}