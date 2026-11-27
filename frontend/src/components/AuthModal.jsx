import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Lock,
  Mail,
  User,
  GraduationCap,
  Building,
  KeyRound,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';

export default function AuthModal({ isOpen, onClose, initialMode = 'LOGIN' }) {
  const { login, register, sendOtp, verifyOtp } = useAuth();
  const [mode, setMode] = useState(initialMode); // LOGIN | REGISTER | OTP
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    rollNumber: '',
    department: 'CSE',
    yearOfStudy: '3rd Year',
    otpCode: ''
  });

  if (!isOpen) return null;

  const updateField = (key, val) => {
    setError('');
    if (key === 'rollNumber') val = val.toUpperCase().trim();
    if (key === 'email') val = val.toLowerCase().trim();
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(form.email, form.password);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        rollNumber: form.rollNumber,
        department: form.department,
        yearOfStudy: form.yearOfStudy
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfoMsg('');
    setDemoOtpHint('');
    try {
      const data = await sendOtp(form.email);
      setOtpSent(true);
      setInfoMsg(data.message);
      if (data.demoOtp) {
        setDemoOtpHint(data.demoOtp);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await verifyOtp({
        email: form.email,
        code: form.otpCode
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('LOGIN');
    setError('');
    setForm(prev => ({ ...prev, email, password }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-600/20 rounded-xl border border-blue-500/30">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">Ventryx Identity Gate</h2>
              <p className="text-[11px] text-slate-400">Role-Based JWT &amp; Institutional OTP</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-2 bg-slate-950/70 border-b border-slate-800">
          {[
            { id: 'LOGIN', label: 'Sign In' },
            { id: 'OTP', label: 'Email OTP' },
            { id: 'REGISTER', label: 'Student Sign Up' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setMode(tab.id); setError(''); setInfoMsg(''); }}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                mode === tab.id
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-950/70 border border-rose-500/40 rounded-xl text-xs text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 bg-emerald-950/70 border border-emerald-500/40 rounded-xl text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <div>{infoMsg}</div>
                {demoOtpHint && (
                  <div className="mt-1.5 font-mono text-sm font-black text-amber-300 bg-black/40 px-2.5 py-1 rounded border border-amber-500/30 inline-block">
                    Demo OTP: {demoOtpHint}
                  </div>
                )}
              </div>
            </div>
          )}

          {mode === 'LOGIN' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => updateField('email', e.target.value)}
                    placeholder="name@college.edu or admin@ventryx.edu"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={e => updateField('password', e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {loading ? 'Signing In...' : 'Sign In to Ventryx'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'OTP' && (
            <div className="space-y-3.5">
              <form onSubmit={handleSendOtp} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">Institutional Email</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={e => updateField('email', e.target.value)}
                      placeholder="student@college.edu"
                      className="flex-1 px-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
                    >
                      {otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                </div>
              </form>

              {otpSent && (
                <form onSubmit={handleVerifyOtp} className="space-y-3 pt-2 border-t border-slate-800">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">6-Digit OTP Code</label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={form.otpCode}
                        onChange={e => updateField('otpCode', e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition disabled:opacity-50"
                  >
                    {loading ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                </form>
              )}
            </div>
          )}

          {mode === 'REGISTER' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => updateField('name', e.target.value)}
                    placeholder="Priya Nair"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    value={form.rollNumber}
                    onChange={e => updateField('rollNumber', e.target.value)}
                    placeholder="23CS112"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono font-bold uppercase text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Department</label>
                  <select
                    value={form.department}
                    onChange={e => updateField('department', e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="CSE">CSE</option>
                    <option value="IT">IT</option>
                    <option value="AIDS">AIDS</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="MECH">MECH</option>
                    <option value="CIVIL">CIVIL</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Year</label>
                  <select
                    value={form.yearOfStudy}
                    onChange={e => updateField('yearOfStudy', e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">College Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={e => updateField('email', e.target.value)}
                  placeholder="priya@college.edu"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Password (min 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={e => updateField('password', e.target.value)}
                  placeholder="Create password"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm rounded-xl shadow-lg transition disabled:opacity-50"
              >
                {loading ? 'Creating Account...' : 'Create Student Account'}
              </button>
            </form>
          )}

          {/* Quick Role Demo Fill Helper */}
          <div className="pt-3 border-t border-slate-800">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Quick Role Fill (Demo Testing)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => fillDemo('admin@ventryx.edu', 'Admin@2026')}
                className="py-1.5 px-2 bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/50 rounded-lg text-[10px] font-bold text-indigo-300 transition"
              >
                Admin Lead
              </button>
              <button
                type="button"
                onClick={() => fillDemo('volunteer@ventryx.edu', 'Gate@2026')}
                className="py-1.5 px-2 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-700/50 rounded-lg text-[10px] font-bold text-emerald-300 transition"
              >
                Gate Volunteer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('aarav.sharma@college.edu', 'Student@2026')}
                className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-[10px] font-bold text-slate-300 transition"
              >
                Student
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
