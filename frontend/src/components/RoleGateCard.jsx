import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Lock, LogOut, Sparkles, ArrowRight, AlertCircle } from 'lucide-react';

export default function RoleGateCard({ allowedRoles, title, description, children }) {
  const { user, authLoading, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (authLoading) {
    return (
      <div className="max-w-md mx-auto py-16 text-center text-sm text-slate-400">
        Verifying Ventryx session...
      </div>
    );
  }

  if (user && allowedRoles.includes(user.role)) {
    return children;
  }

  const handleStaffLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickFillStaff = (roleType) => {
    setError('');
    if (roleType === 'ADMIN') {
      setEmail('admin@ventryx.edu');
      setPassword('Admin@2026');
    } else {
      setEmail('volunteer@ventryx.edu');
      setPassword('Gate@2026');
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="text-center">
          <div className="inline-flex p-3 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-2xl mb-3">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-white">{title}</h2>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">{description}</p>
          <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-blue-300">
            Required Role: {allowedRoles.join(' or ')}
          </div>
        </div>

        {user && !allowedRoles.includes(user.role) && (
          <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-slate-300 flex items-center justify-between">
            <div>
              Signed in as <strong className="text-white">{user.email}</strong> ({user.role})
            </div>
            <button
              onClick={logout}
              className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 text-rose-300 rounded-lg text-[11px] font-bold flex items-center gap-1"
            >
              <LogOut className="w-3 h-3" />
              Switch
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 bg-rose-950/70 border border-rose-500/40 rounded-xl text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleStaffLogin} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">Staff Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value.toLowerCase().trim())}
              placeholder="volunteer@ventryx.edu or admin@ventryx.edu"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter staff password"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : 'Unlock Staff Console'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-slate-800">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-400" />
            Demo Staff Quick-Fill
          </div>
          <div className="flex gap-2">
            {allowedRoles.includes('VOLUNTEER') && (
              <button
                type="button"
                onClick={() => quickFillStaff('VOLUNTEER')}
                className="flex-1 py-2 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-700/50 rounded-xl text-xs font-bold text-emerald-300 transition"
              >
                Fill Gate Volunteer
              </button>
            )}
            <button
              type="button"
              onClick={() => quickFillStaff('ADMIN')}
              className="flex-1 py-2 bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/50 rounded-xl text-xs font-bold text-indigo-300 transition"
            >
              Fill Chief Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
