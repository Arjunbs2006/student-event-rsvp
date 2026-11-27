import React, { useState, useEffect } from 'react';
import HeroIntro from './components/HeroIntro';
import RegisterForm from './components/RegisterForm';
import GateScanner from './components/GateScanner';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import ArchitectureGuide from './components/ArchitectureGuide';
import AuthModal from './components/AuthModal';
import { useAuth } from './context/AuthContext';
import {
  QrCode,
  Camera,
  BarChart3,
  BookOpen,
  Home,
  ShieldCheck,
  LogIn,
  LogOut,
  UserCheck
} from 'lucide-react';

export default function App() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('INTRO');
  const [apiHealthy, setApiHealthy] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('LOGIN');

  const openAuthModal = (mode = 'LOGIN') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
  };

  useEffect(() => {
    const checkApiHealth = async () => {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        setApiHealthy(data.status === 'healthy');
      } catch (err) {
        setApiHealthy(false);
      }
    };

    checkApiHealth();
    const interval = setInterval(checkApiHealth, 12000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'INTRO', label: 'Overview', icon: Home },
    { id: 'REGISTER', label: 'Student RSVP', icon: QrCode },
    { id: 'SCANNER', label: 'Gate Scanner', icon: Camera },
    { id: 'ANALYTICS', label: 'Live Analytics', icon: BarChart3 },
    { id: 'ARCHITECTURE', label: 'Blueprint', icon: BookOpen }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Main Navigation Header */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Ventryx Logo Brand */}
          <div
            onClick={() => setActiveTab('INTRO')}
            className="flex items-center gap-3 cursor-pointer group flex-shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition">
              <span className="font-black text-white text-lg tracking-tighter">V</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-white text-base tracking-tight">Ventryx</span>
                <span className="text-[10px] uppercase font-mono font-bold bg-blue-900/60 text-blue-300 border border-blue-700/50 px-1.5 py-0.5 rounded">
                  v2.1
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Venue &bull; Entry &bull; Matrix
              </p>
            </div>
          </div>

          {/* Navigation Pill Menu */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 font-bold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Auth Controls & API Health */}
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono mr-1">
              <span
                className={`w-2 h-2 rounded-full ${
                  apiHealthy === true
                    ? 'bg-emerald-400 animate-pulse'
                    : apiHealthy === false
                    ? 'bg-rose-500'
                    : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-400 text-[11px]">
                {apiHealthy === true ? 'Online' : apiHealthy === false ? 'Offline' : '...'}
              </span>
            </div>

            {user ? (
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                <div className="text-left leading-tight">
                  <div className="text-[11px] font-bold text-white max-w-[110px] truncate">{user.name}</div>
                  <div className="text-[9px] font-mono font-bold text-blue-400 uppercase">{user.role}</div>
                </div>
                <button
                  onClick={logout}
                  title="Sign out"
                  className="p-1 text-slate-400 hover:text-rose-400 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('LOGIN')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Tablet/Mobile Navigation Row */}
        <div className="flex lg:hidden overflow-x-auto px-4 py-2 border-t border-slate-800 bg-slate-900/95 gap-1.5 scrollbar-none">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white font-bold'
                    : 'text-slate-400 bg-slate-950/60 border border-slate-800'
                }`}
              >
                <Icon className="w-3 h-3" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Body View */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'INTRO' && (
          <HeroIntro onNavigate={(tab) => setActiveTab(tab)} />
        )}

        {activeTab === 'REGISTER' && (
          <RegisterForm
            onNavigateToScanner={() => setActiveTab('SCANNER')}
            onOpenAuth={openAuthModal}
          />
        )}

        {activeTab === 'SCANNER' && (
          <GateScanner />
        )}

        {activeTab === 'ANALYTICS' && (
          <AnalyticsDashboard />
        )}

        {activeTab === 'ARCHITECTURE' && (
          <ArchitectureGuide />
        )}
      </main>

      {/* Application Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/60 py-6 mt-12 text-slate-400 text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              <strong>Ventryx (Venue + Entry + Matrix)</strong> &bull; React.js &bull; Node.js/Express &bull; RBAC JWT + Email OTP &bull; MongoDB / Resilient Store
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-500 font-mono">
            <span>The 2-Second Rule UX</span>
            <span>&bull;</span>
            <span>Railway HTTPS Ready</span>
            <span>&bull;</span>
            <span>Compound Index (eventId + rollNumber)</span>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authInitialMode}
      />
    </div>
  );
}
