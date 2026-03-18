import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, GitBranch, Clock, ScrollText, Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
  const { pathname } = useLocation();
  const { user }     = useAuth();

  const items = [
    { to: '/dashboard', label: 'Dashboard',   icon: LayoutDashboard, roles: null   },
    { to: '/workflows', label: 'Workflows',    icon: GitBranch,       roles: null   },
    {
      to: '/audit', label: 'My Approvals',
      icon: Clock,
      roles: ['manager', 'hr', 'finance', 'ceo'],
      badge: true
    },
    { to: '/audit',  label: 'Audit Log',   icon: ScrollText, roles: null },
    { to: '/admin',  label: 'Admin Panel', icon: Shield,     roles: ['admin'] }
  ];

  const visible = items.filter((item) =>
    !item.roles || item.roles.includes(user?.role)
  );

  return (
    <div className="flex flex-col gap-1 p-3 pt-6">
      {visible.map(({ to, label, icon: Icon }) => {
        const active = pathname === to || (to !== '/workflows' && pathname.startsWith(to) && to !== '/audit')
          || (to === '/audit' && pathname === '/audit');
        return (
          <Link key={`${to}-${label}`} to={to}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm
              font-medium transition-colors
              ${active
                ? 'bg-blue-50 text-blue-700 border border-blue-100'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
            <Icon size={17} className={active ? 'text-blue-600' : 'text-gray-400'} />
            {label}
          </Link>
        );
      })}
    </div>
  );
}