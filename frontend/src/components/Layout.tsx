import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { 
  Plane, LayoutDashboard, CalendarDays, ShieldAlert, 
  FileSearch, LogOut, User as UserIcon
} from 'lucide-react';

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { name: 'Sortie Board', path: '/sorties', icon: <CalendarDays size={18} /> },
    { name: 'Aircraft Readiness', path: '/aircraft', icon: <ShieldAlert size={18} /> },
    { name: 'Audit Logs', path: '/audit-logs', icon: <FileSearch size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-slate-900 border-b border-slate-800/80 sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="bg-brand-600 text-white p-1.5 rounded-lg">
                <Plane size={20} className="transform -rotate-45" />
              </div>
              <div>
                <span className="font-extrabold text-white tracking-wider text-lg">SKYNET</span>
                <span className="text-[10px] text-slate-500 font-bold block -mt-1 tracking-widest">AIRMAN OPERATIONS</span>
              </div>
            </div>

            {/* Nav Links */}
            <nav className="hidden md:flex space-x-1">
              {navItems.map((item) => {
                const isActive = location.pathname.startsWith(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                      isActive 
                        ? 'bg-slate-800 text-white border border-slate-700/60 shadow-md' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850'
                    }`}
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Profile / Logout */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2.5 bg-slate-950 border border-slate-850 px-3.5 py-1.5 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-brand-950 border border-brand-900 flex items-center justify-center text-brand-400">
                  <UserIcon size={16} />
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-slate-200 leading-tight">{user?.full_name}</p>
                  <span className="text-[9px] uppercase font-extrabold tracking-widest text-brand-400 block mt-0.5">
                    {user?.role.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="p-2.5 rounded-xl bg-slate-800/40 hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-slate-850 hover:border-red-900/60 transition-all"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile navigation bar */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-around text-xs">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center space-y-1 py-1 px-2.5 rounded-lg transition-all ${
                isActive ? 'text-brand-400 font-bold bg-slate-950' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900/40 border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} AIRMAN Aeronautics Pvt. Ltd. All rights reserved. Skynet SaaS Terminal.</p>
      </footer>
    </div>
  );
};
export default Layout;
