import { Link, useLocation } from 'react-router-dom';
import { GitBranch, Zap } from 'lucide-react';

const NAV_LINKS = [
  { to: '/workflows', label: 'Workflows' },
  { to: '/audit',     label: 'Audit Log' }
];

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-6 gap-8"
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 4px 40px rgba(139,92,246,0.15)'
      }}
    >
      {/* Logo */}
      <Link to="/workflows" className="flex items-center gap-3 shrink-0 group">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #7c3aed, #06b6d4)',
            boxShadow: '0 0 20px rgba(139,92,246,0.5)'
          }}
        >
          <GitBranch size={18} className="text-white" />
        </div>
        <div>
          <span className="text-white font-bold text-base tracking-wide">
            Workflow
          </span>
          <span
            className="font-bold text-base tracking-wide ml-1"
            style={{
              background: 'linear-gradient(to right, #a78bfa, #22d3ee)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            Engine
          </span>
        </div>
      </Link>

      {/* Nav links */}
      <div className="flex items-center gap-1">
        {NAV_LINKS.map(({ to, label }) => {
          const active =
            pathname === to ||
            (to !== '/' && pathname.startsWith(to + '/'));
          return (
            <Link
              key={to}
              to={to}
              className="relative px-4 py-2 rounded-lg text-sm font-medium
                transition-all duration-200"
              style={{
                color:      active ? '#fff' : '#94a3b8',
                background: active ? 'rgba(139,92,246,0.2)' : 'transparent'
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              {label}
              {active && (
                <span
                  className="absolute bottom-0 left-1/2 -translate-x-1/2
                    w-4 h-0.5 rounded-full"
                  style={{
                    background: 'linear-gradient(to right, #7c3aed, #06b6d4)'
                  }}
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* Right side indicator */}
      <div className="ml-auto flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
          bg-white/5 border border-white/10">
          <Zap size={12} className="text-violet-400" />
          <span className="text-xs text-gray-400">Live</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400
            shadow-sm shadow-emerald-400/60 animate-pulse" />
        </div>
      </div>
    </nav>
  );
}