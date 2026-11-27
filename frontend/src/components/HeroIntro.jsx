import React from 'react';
import {
  QrCode,
  Zap,
  Camera,
  BarChart3,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  BookOpen,
  ShieldCheck
} from 'lucide-react';

export default function HeroIntro({ onNavigate }) {
  return (
    <div className="max-w-5xl mx-auto py-2 space-y-8 animate-fade-in">
      {/* Hero Banner Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border border-blue-800/50 p-8 sm:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 text-xs font-semibold mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span>VENTRYX &bull; Venue + Entry + Matrix &bull; Live</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            TECHFEST 2026 &amp; AI Symposium
          </h1>

          <p className="text-base sm:text-lg text-slate-300 mt-3 leading-relaxed">
            Reserve your auditorium seat on <strong>Ventryx</strong>, verify your institutional identity via Email OTP, receive a cryptographically signed digital pass, and clear gates in under 2 seconds.
          </p>

          <div className="flex flex-wrap items-center gap-4 mt-6 text-xs text-slate-300 font-medium">
            <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-700">
              <Calendar className="w-4 h-4 text-blue-400" />
              <span>November 24, 2026</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-700">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>09:00 AM IST &bull; Gate 2</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-700">
              <MapPin className="w-4 h-4 text-rose-400" />
              <span>Main Auditorium, East Campus</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-emerald-700/50 text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>RBAC + Email OTP Secured</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-8">
            <button
              onClick={() => onNavigate('REGISTER')}
              className="py-3 px-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 flex items-center gap-2 transition transform active:scale-[0.99]"
            >
              <QrCode className="w-5 h-5" />
              Claim Ventryx RSVP Pass
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('SCANNER')}
              className="py-3 px-5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 flex items-center gap-2 transition"
            >
              <Camera className="w-4 h-4 text-blue-400" />
              Volunteer Gate Scanner
            </button>

            <button
              onClick={() => onNavigate('ARCHITECTURE')}
              className="py-3 px-5 bg-slate-900/80 hover:bg-slate-800 text-blue-300 font-semibold rounded-xl border border-blue-900/60 flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4" />
              System Architecture &amp; Blueprint
            </button>
          </div>
        </div>
      </div>

      {/* Feature Pillar Highlights */}
      <div>
        <div className="text-center max-w-xl mx-auto mb-6">
          <h2 className="text-xl font-bold text-white">Ventryx Venue + Entry + Matrix Architecture</h2>
          <p className="text-xs text-slate-400 mt-1">
            Engineered for high-conversion campus registration, role-based access control, and 2-second gate throughput
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div
            onClick={() => onNavigate('REGISTER')}
            className="cursor-pointer group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-blue-500/60 rounded-2xl p-5 shadow-lg transition-all"
          >
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl w-fit mb-3 group-hover:bg-blue-500/20 group-hover:text-blue-300 transition">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white group-hover:text-blue-300 transition flex items-center justify-between">
              Student RSVP &amp; Pass
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition transform group-hover:translate-x-1" />
            </h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              6-digit institutional Email OTP verification, auto-caps roll numbers, seat capacity lock, and instant airline boarding pass PNG export.
            </p>
          </div>

          <div
            onClick={() => onNavigate('SCANNER')}
            className="cursor-pointer group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-emerald-500/60 rounded-2xl p-5 shadow-lg transition-all"
          >
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl w-fit mb-3 group-hover:bg-emerald-500/20 group-hover:text-emerald-300 transition">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition flex items-center justify-between">
              The "2-Second Rule" Matrix
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition transform group-hover:translate-x-1" />
            </h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Role-protected volunteer camera scanner with full-screen color-coded overlays (Green/Amber/Red), duplicate blocking, and auto-resume loop.
            </p>
          </div>

          <div
            onClick={() => onNavigate('ANALYTICS')}
            className="cursor-pointer group bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-indigo-500/60 rounded-2xl p-5 shadow-lg transition-all"
          >
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl w-fit mb-3 group-hover:bg-indigo-500/20 group-hover:text-indigo-300 transition">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition flex items-center justify-between">
              Admin Command &amp; Analytics
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition transform group-hover:translate-x-1" />
            </h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Protected organizer console for live auditorium fill rates, staff provisioning, sub-checkpoint tracking, and automated waitlist promotion.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
