import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GitBranch, Mail, Lock, CheckCircle } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { auth } from '../api/axios';
import { useAuth } from '../context/AuthContext';

const DEMO_CREDS = [
  { role: 'Manager',  email: 'manager@company.com', password: 'manager123', color: 'bg-blue-100 text-blue-700' },
  { role: 'HR',       email: 'hr@company.com',      password: 'hr123',      color: 'bg-purple-100 text-purple-700' },
  { role: 'Finance',  email: 'finance@company.com', password: 'finance123', color: 'bg-green-100 text-green-700' },
  { role: 'CEO',      email: 'ceo@company.com',     password: 'ceo123',     color: 'bg-orange-100 text-orange-700' },
  { role: 'Admin',    email: 'admin@company.com',   password: 'admin123',   color: 'bg-red-100 text-red-700' }
];

export default function LoginPage() {
  const navigate  = useNavigate();
  const { login } = useAuth();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Email and password are required.'); return; }
    setLoading(true);
    try {
      const res = await auth.login({ email, password });
      login(res.data.token, res.data.user);
      toast.success(`Welcome back, ${res.data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(cred) {
    setEmail(cred.email);
    setPassword(cred.password);
    setError('');
  }

  return (
    <div className="min-h-screen flex">
      <Toaster position="top-right" />

      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900
        flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <GitBranch size={22} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-xl">Workflow Engine</h1>
            <p className="text-blue-300 text-xs">Staff Portal</p>
          </div>
        </div>

        <div>
          <h2 className="text-3xl font-bold mb-4 leading-tight">
            Automate your<br />business workflows
          </h2>
          <p className="text-blue-200 mb-8 text-sm leading-relaxed">
            Manage approvals, track requests, and keep your team aligned with intelligent workflow automation.
          </p>
          <div className="space-y-3">
            {[
              'Multi-level approval workflows',
              'Real-time execution tracking',
              'Role-based access control',
              'Complete audit trail'
            ].map((f) => (
              <div key={f} className="flex items-center gap-3">
                <CheckCircle size={16} className="text-green-400 shrink-0" />
                <span className="text-blue-100 text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/10 rounded-xl p-4 border border-white/20">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider mb-2">
            👤 Employees — No Login Needed
          </p>
          <p className="text-white/80 text-sm">
            If you're submitting a request, go to the{' '}
            <button
              onClick={() => navigate('/workflows')}
              className="underline text-blue-300 hover:text-white"
            >
              Workflows page
            </button>{' '}
            — no account required.
          </p>
        </div>
      </div>

      {/* Right panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <GitBranch size={20} className="text-blue-600" />
            <span className="font-bold text-gray-800">Workflow Engine</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-1">Staff Login</h2>
          <p className="text-gray-500 text-sm mb-8">Sign in with your staff credentials</p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-9 pr-4 py-3 text-sm border border-gray-200 rounded-xl
                    focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-3 text-sm border border-gray-200 rounded-xl
                    focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl
                font-semibold text-sm transition-colors shadow-sm disabled:opacity-60
                flex items-center justify-center gap-2"
            >
              {loading ? (
                <><span className="w-4 h-4 border-2 border-white border-t-transparent
                  rounded-full animate-spin" />Signing in…</>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-8">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Demo Credentials — Click to fill
            </p>
            <div className="space-y-2">
              {DEMO_CREDS.map((c) => (
                <button
                  key={c.role}
                  onClick={() => fillDemo(c)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white
                    border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50
                    transition-colors text-left group"
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${c.color}`}>
                      {c.role}
                    </span>
                    <span className="text-xs text-gray-600">{c.email}</span>
                  </div>
                  <span className="text-xs text-gray-400 font-mono group-hover:text-blue-500">
                    {c.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}