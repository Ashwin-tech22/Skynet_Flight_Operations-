import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Shield, Lock, Plane, AlertCircle } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [selectedEmail, setSelectedEmail] = useState<string>('dispatcher@airman.com');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mockUsers = [
    { name: 'Admin User', role: 'ADMIN', email: 'admin@airman.com', desc: 'Manage all aspects & settings' },
    { name: 'Dispatch Officer', role: 'DISPATCHER', email: 'dispatcher@airman.com', desc: 'Create, release & log sorties' },
    { name: 'Capt. Rao', role: 'INSTRUCTOR', email: 'rao@airman.com', desc: 'Submit cadet training progress' },
    { name: 'Chief Flying Instructor', role: 'CFI', email: 'cfi@airman.com', desc: 'Approve or reject cadet lessons' },
    { name: 'Arjun Menon', role: 'CADET', email: 'arjun@airman.com', desc: 'View own flights and approved remarks' },
    { name: 'Maintenance Officer', role: 'MAINTENANCE_OFFICER', email: 'maintenance@airman.com', desc: 'Report defects and ground/ready aircraft' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(selectedEmail);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Login failed. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-900/20 via-slate-950 to-slate-950 pointer-events-none"></div>
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative">
        <div className="flex justify-center">
          <div className="bg-brand-950 border border-brand-900 text-brand-400 p-3.5 rounded-2xl shadow-xl shadow-brand-950/20">
            <Plane size={36} className="transform -rotate-45" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white tracking-tight">
          SKYNET Operations
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400 font-medium">
          Flight School Operations SaaS by <span className="text-brand-400 font-semibold">AIRMAN</span>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative">
        <div className="bg-slate-900/60 border border-slate-800/80 backdrop-blur-xl py-8 px-4 shadow-2xl rounded-2xl sm:px-10">
          {error && (
            <div className="mb-4 bg-red-950/60 border border-red-900/60 text-red-300 p-3 rounded-xl flex items-center space-x-2 text-sm">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="role-select" className="block text-sm font-semibold text-slate-300 mb-2">
                Select Mock Operator Profile
              </label>
              <div className="relative">
                <select
                  id="role-select"
                  value={selectedEmail}
                  onChange={(e) => setSelectedEmail(e.target.value)}
                  className="block w-full rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200 py-3 px-4 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/80 transition-colors text-sm"
                >
                  {mockUsers.map((u) => (
                    <option key={u.email} value={u.email}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Profile Card info */}
            {(() => {
              const current = mockUsers.find(u => u.email === selectedEmail);
              return (
                <div className="bg-slate-950/40 border border-slate-800/60 p-4 rounded-xl text-xs space-y-1">
                  <div className="flex items-center space-x-1.5 text-brand-400 font-bold">
                    <Shield size={12} />
                    <span>Role Permission: {current?.role}</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">{current?.desc}</p>
                  <p className="text-[10px] text-slate-500 font-mono pt-1">Email: {current?.email}</p>
                </div>
              );
            })()}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-brand-600 hover:bg-brand-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-brand-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-brand-950/20"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <Lock size={16} />
                    <span>Enter Skynet Console</span>
                  </div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
export default Login;
