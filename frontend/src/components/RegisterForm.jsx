import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import {
  QrCode,
  Download,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Users,
  ShieldCheck,
  Building,
  GraduationCap,
  Mail,
  User,
  ArrowRight,
  RefreshCw,
  Search,
  KeyRound,
  LogIn,
  XCircle
} from 'lucide-react';

export default function RegisterForm({ onNavigateToScanner, onOpenAuth }) {
  const { user, token, authFetch, sendOtp, verifyOtp } = useAuth();

  const [formData, setFormData] = useState({
    eventId: 'TECHFEST-2026',
    studentName: '',
    rollNumber: '',
    collegeEmail: '',
    department: 'CSE',
    yearOfStudy: '3rd Year',
    category: 'General Student',
    squadCode: ''
  });

  const [stats, setStats] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Verification state for non-authenticated guests
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerifiedToken, setOtpVerifiedToken] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  // Lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [showLookup, setShowLookup] = useState(false);
  const passCardRef = useRef(null);

  const isEmailVerified = Boolean(
    (user && (user.role === 'ADMIN' || user.email === formData.collegeEmail.toLowerCase())) ||
    otpVerifiedToken
  );

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/events/TECHFEST-2026/stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (err) {
      console.warn('Could not fetch live seat stats:', err);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  // Pre-fill profile and load existing pass if signed in
  useEffect(() => {
    if (!user) return;
    setFormData(prev => ({
      ...prev,
      studentName: prev.studentName || user.name || '',
      rollNumber: prev.rollNumber || (user.rollNumber && !user.rollNumber.includes('STAFF') && !user.rollNumber.includes('01') ? user.rollNumber : ''),
      collegeEmail: prev.collegeEmail || (user.role === 'STUDENT' ? user.email : ''),
      department: user.department && user.department !== 'Administration' && user.department !== 'Operations' ? user.department : prev.department,
      yearOfStudy: user.yearOfStudy && !['Staff', 'Faculty / Lead'].includes(user.yearOfStudy) ? user.yearOfStudy : prev.yearOfStudy
    }));

    if (user.role === 'STUDENT' && token) {
      authFetch('/api/tickets/my-pass')
        .then(r => r.json())
        .then(data => {
          if (data.success && data.ticket && data.ticket.status !== 'CANCELLED') {
            setTicket(data.ticket);
          }
        })
        .catch(() => {});
    }
  }, [user, token, authFetch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setError('');
    if (name === 'rollNumber') {
      setFormData(prev => ({ ...prev, [name]: value.toUpperCase().trim() }));
    } else if (name === 'collegeEmail') {
      setOtpSent(false);
      setOtpVerifiedToken('');
      setDemoOtpHint('');
      setFormData(prev => ({ ...prev, [name]: value.toLowerCase().trim() }));
    } else if (name === 'squadCode') {
      setFormData(prev => ({ ...prev, [name]: value.toUpperCase().trim() }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSendOtp = async () => {
    if (!formData.collegeEmail || !formData.collegeEmail.includes('@')) {
      setError('Please enter your college email address first.');
      return;
    }
    setError('');
    setOtpLoading(true);
    try {
      const data = await sendOtp(formData.collegeEmail);
      setOtpSent(true);
      if (data.demoOtp) {
        setDemoOtpHint(data.demoOtp);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) return;
    setError('');
    setOtpLoading(true);
    try {
      const data = await verifyOtp({
        email: formData.collegeEmail,
        code: otpCode,
        name: formData.studentName,
        rollNumber: formData.rollNumber,
        department: formData.department,
        yearOfStudy: formData.yearOfStudy
      });
      setOtpVerifiedToken(data.otpVerifiedToken || 'verified');
      setOtpSent(false);
      setDemoOtpHint('');
    } catch (err) {
      setError(err.message);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isEmailVerified) {
      setError('Please verify your institutional email via the 6-digit OTP code or Sign In first.');
      return;
    }

    setLoading(true);
    try {
      const response = await authFetch('/api/tickets/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          otpVerifiedToken: otpVerifiedToken || undefined
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to complete RSVP registration.');
      }

      setTicket(data.ticket);
      fetchStats();

      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setError('');
    if (!user) {
      onOpenAuth && onOpenAuth('OTP');
      return;
    }
    setLookupLoading(true);

    try {
      const res = await authFetch(`/api/tickets/lookup?query=${encodeURIComponent(lookupQuery.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Ticket not found.');
      setTicket({
        ...data.ticket,
        qrCode: data.ticket.qrImageDataUrl
      });
      setShowLookup(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleCancelPass = async () => {
    if (!ticket) return;
    if (!window.confirm(`Cancel RSVP pass for ${ticket.rollNumber}? Any waitlisted student will be promoted.`)) return;
    try {
      const res = await authFetch('/api/tickets/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rollNumber: ticket.rollNumber, eventId: ticket.eventId })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setTicket(null);
      fetchStats();
    } catch (err) {
      setError(err.message);
    }
  };

  // Download pass as PNG image
  const downloadPassImage = () => {
    if (!ticket) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 420;
    const height = 660;
    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 16);
    ctx.fill();

    // Top Header Band (Dark Navy #1e3a8a)
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(0, 0, width, 110, [16, 16, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VENTRYX • OFFICIAL DIGITAL ENTRY PASS', width / 2, 28);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Inter, sans-serif';
    ctx.fillText(ticket.eventId || 'TECHFEST-2026', width / 2, 54);

    ctx.fillStyle = '#bfdbfe';
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText('Nov 24, 2026 • 09:00 AM • Main Auditorium (Gate 2)', width / 2, 78);

    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 110);
    ctx.lineTo(width, 110);
    ctx.stroke();
    ctx.setLineDash([]);

    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(80, 130, 260, 260);
      ctx.drawImage(qrImg, 90, 140, 240, 240);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ticket.studentName, width / 2, 430);

      ctx.fillStyle = '#1e3a8a';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText(`${ticket.rollNumber}  •  ${ticket.department} (${ticket.yearOfStudy || '3rd Year'})`, width / 2, 455);

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.roundRect(width / 2 - 60, 475, 120, 26, 6);
      ctx.fill();

      ctx.fillStyle = '#0369a1';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText((ticket.category || 'GENERAL STUDENT').toUpperCase(), width / 2, 492);

      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(24, 520, width - 48, 80, 8);
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.font = '10px Inter, sans-serif';
      ctx.fillText('VENTRYX FALLBACK VERIFICATION CODE', width / 2, 545);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText(ticket.fallbackCode || 'VX26-89A4', width / 2, 572);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px Inter, sans-serif';
      ctx.fillText('Ventryx HMAC-SHA256 Signed • Non-Transferable', width / 2, 590);

      const link = document.createElement('a');
      link.download = `Ventryx-Pass-${ticket.rollNumber}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.src = ticket.qrCode;
  };

  if (ticket) {
    return (
      <div className="max-w-md mx-auto py-4">
        <div className="bg-emerald-950/60 border border-emerald-500/40 rounded-xl p-4 mb-6 text-center animate-fade-in">
          <div className="inline-flex p-2 bg-emerald-500/20 text-emerald-400 rounded-full mb-2">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-emerald-200">
            {ticket.status === 'CONFIRMED' ? 'Ventryx Pass Confirmed!' : 'Added to Priority Waitlist'}
          </h2>
          <p className="text-sm text-emerald-300/80 mt-1">
            Your cryptographic digital entry matrix has been issued and linked to your identity.
          </p>
        </div>

        {/* Boarding Pass Card */}
        <div
          ref={passCardRef}
          className="relative bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden border-2 border-[#1e3a8a]"
        >
          <div className="bg-[#1e3a8a] text-white p-5 text-center relative">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-200 tracking-wider uppercase mb-1">
              <span>Ventryx • Gate 2</span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Verified Token
              </span>
            </div>
            <h3 className="text-2xl font-black tracking-tight">{ticket.eventId || 'TECHFEST-2026'}</h3>
            <p className="text-xs text-blue-200 mt-1 font-medium">
              Nov 24, 2026 &bull; Reporting: 09:00 AM IST
            </p>
            <div className="inline-block mt-2 px-3 py-0.5 bg-blue-900/60 text-blue-100 rounded-full text-[11px] font-mono border border-blue-400/30">
              Main Auditorium &bull; Hall 2
            </div>

            <div className="absolute -bottom-3 -left-3 w-6 h-6 bg-slate-950 rounded-full" />
            <div className="absolute -bottom-3 -right-3 w-6 h-6 bg-slate-950 rounded-full" />
          </div>

          <div className="border-b-2 border-dashed border-slate-300 w-full" />

          <div className="p-6 text-center bg-white flex flex-col items-center">
            <div className="p-2 bg-white border border-slate-200 rounded-xl shadow-inner">
              <img
                src={ticket.qrCode}
                alt="Ventryx QR Entry Pass"
                className="w-60 h-60 object-contain mx-auto"
                style={{ minWidth: '240px', minHeight: '240px' }}
              />
            </div>
            <p className="text-[11px] text-slate-500 font-mono mt-2 tracking-wide uppercase">
              4-Module White Quiet Zone • 100% Brightness Recommended
            </p>

            <div className="w-full mt-5 pt-4 border-t border-slate-200">
              <div className="text-xl font-bold text-slate-900 mb-1">
                {ticket.studentName}
              </div>

              <div className="flex items-center justify-center gap-2 mb-3">
                <span className="font-mono text-base font-black text-[#1e3a8a] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  {ticket.rollNumber}
                </span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-sm font-semibold text-slate-700">
                  {ticket.department} ({ticket.yearOfStudy || '3rd Year'})
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-left bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-semibold">Pass Type</span>
                  <span className="font-bold text-slate-800">{ticket.category || 'General Student'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase text-[10px] font-semibold">College Email</span>
                  <span className="font-mono text-slate-800 truncate block" title={ticket.collegeEmail}>
                    {ticket.collegeEmail}
                  </span>
                </div>
                {ticket.squadCode && (
                  <div className="col-span-2 pt-1 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-slate-500 uppercase text-[10px] font-semibold">Hackathon Squad</span>
                    <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                      #{ticket.squadCode}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="w-full mt-4 bg-slate-100 border border-slate-200 rounded-lg p-2.5 text-center">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                Cracked Screen Fallback Hash
              </span>
              <span className="font-mono text-lg font-black tracking-widest text-slate-900">
                {ticket.fallbackCode || 'VX26-89A4'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <button
            onClick={downloadPassImage}
            className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99]"
          >
            <Download className="w-5 h-5" />
            Download Ventryx Pass (PNG)
          </button>

          <div className="p-3 bg-slate-800/80 border border-slate-700/60 rounded-xl text-xs text-slate-300 flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              <strong>Tip:</strong> Save this PNG to your phone gallery and set screen brightness to 100% at the gate!
            </span>
          </div>

          <div className="flex gap-2 pt-1">
            {user?.role === 'ADMIN' && (
              <button
                onClick={() => {
                  setTicket(null);
                  setFormData({
                    eventId: 'TECHFEST-2026',
                    studentName: '',
                    rollNumber: '',
                    collegeEmail: '',
                    department: 'CSE',
                    yearOfStudy: '3rd Year',
                    category: 'General Student',
                    squadCode: ''
                  });
                }}
                className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Register Another
              </button>
            )}

            {user && (
              <button
                onClick={handleCancelPass}
                className="flex-1 py-2.5 px-3 bg-rose-950/60 hover:bg-rose-900 text-rose-300 text-xs font-semibold rounded-lg border border-rose-800/60 flex items-center justify-center gap-1.5 transition"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel My RSVP
              </button>
            )}

            {onNavigateToScanner && ['VOLUNTEER', 'ADMIN'].includes(user?.role) && (
              <button
                onClick={onNavigateToScanner}
                className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-blue-300 text-xs font-semibold rounded-lg border border-blue-900/50 flex items-center justify-center gap-1.5 transition"
              >
                <QrCode className="w-3.5 h-3.5" />
                Open Scanner
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-2">
      {/* Live Availability Indicator Badge */}
      <div className="mb-6 bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700/80 rounded-2xl p-4 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Ventryx Live Seat Matrix
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
            {stats ? `${stats.remainingSeats} of ${stats.maxCapacity} Seats Remaining` : 'Loading availability...'}
          </span>
        </div>

        <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-700/50">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-700 ease-out"
            style={{ width: `${stats ? stats.fillPercentage : 60}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
          <span>{stats ? `${stats.registeredCount} Confirmed Students` : 'Checking registry...'}</span>
          <span className="text-amber-300 font-semibold">Filling Fast &bull; Lock your seat now</span>
        </div>
      </div>

      {/* Main Registration Card */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 shadow-2xl backdrop-blur-sm">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-700/60">
          <div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-blue-400" />
              Ventryx Student RSVP
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Verified college identity &amp; cryptographic QR pass issuance
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLookup(!showLookup)}
            className="text-xs text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 underline underline-offset-4"
          >
            <Search className="w-3.5 h-3.5" />
            {showLookup ? 'Back to Form' : 'Find My Pass'}
          </button>
        </div>

        {showLookup ? (
          <form onSubmit={handleLookup} className="space-y-4 mb-4 bg-slate-900/70 p-4 rounded-xl border border-slate-700">
            <h3 className="text-sm font-bold text-slate-200">Already Registered? Retrieve Your Pass</h3>
            <p className="text-xs text-slate-400">
              {user
                ? 'Enter your Roll Number, Fallback Hash (VX26-XXXX), or Email.'
                : 'Sign in or verify your email via OTP to securely retrieve your digital pass.'}
            </p>
            <div>
              <input
                type="text"
                placeholder="e.g. 22CS104 or student@college.edu"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {error && (
              <div className="text-xs text-red-400 bg-red-950/60 p-2.5 rounded-lg border border-red-500/30">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={lookupLoading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5"
            >
              {!user ? (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  Verify Email / Sign In to Retrieve
                </>
              ) : lookupLoading ? 'Searching...' : 'Retrieve Digital Pass'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 bg-rose-950/70 border border-rose-500/50 rounded-xl text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold">Notice: </strong>
                  {error}
                </div>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-400" />
                Full Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="studentName"
                required
                value={formData.studentName}
                onChange={handleChange}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            {/* Roll Number & Department */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                    Roll Number <span className="text-rose-400">*</span>
                  </span>
                  <span className="text-[10px] text-blue-400 font-mono">AUTO-CAPS</span>
                </label>
                <input
                  type="text"
                  name="rollNumber"
                  required
                  value={formData.rollNumber}
                  onChange={handleChange}
                  placeholder="e.g. 22CS104"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono font-bold text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase transition tracking-wider"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-blue-400" />
                  Department <span className="text-rose-400">*</span>
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                  <option value="CSE">Computer Science &amp; Eng (CSE)</option>
                  <option value="IT">Information Technology (IT)</option>
                  <option value="AIDS">AI &amp; Data Science (AIDS)</option>
                  <option value="ECE">Electronics &amp; Communication (ECE)</option>
                  <option value="EEE">Electrical &amp; Electronics (EEE)</option>
                  <option value="MECH">Mechanical Engineering (MECH)</option>
                  <option value="CIVIL">Civil Engineering</option>
                  <option value="MBA">Management Studies (MBA)</option>
                </select>
              </div>
            </div>

            {/* College Email + Inline OTP Verification */}
            <div className="p-3.5 bg-slate-900/70 border border-slate-700/80 rounded-xl space-y-2.5">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  College Email Verification <span className="text-rose-400">*</span>
                </span>
                {isEmailVerified ? (
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-400 font-semibold">OTP Required</span>
                )}
              </label>

              <div className="flex gap-2">
                <input
                  type="email"
                  name="collegeEmail"
                  required
                  value={formData.collegeEmail}
                  onChange={handleChange}
                  placeholder="student.name@college.edu"
                  className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 lowercase"
                />
                {!isEmailVerified && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpLoading || !formData.collegeEmail}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition disabled:opacity-50 whitespace-nowrap"
                  >
                    {otpLoading ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
                  </button>
                )}
              </div>

              {otpSent && !isEmailVerified && (
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  {demoOtpHint && (
                    <div className="text-[11px] text-amber-200 bg-amber-950/50 border border-amber-500/30 px-2.5 py-1.5 rounded-lg flex items-center justify-between">
                      <span>SMTP offline — Demo Verification Code:</span>
                      <strong className="font-mono text-sm tracking-widest text-amber-300">{demoOtpHint}</strong>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <KeyRound className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono font-bold tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={otpLoading || otpCode.length < 6}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
                    >
                      Verify Code
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Year of Study & Pass Category */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Year of Study
                </label>
                <select
                  name="yearOfStudy"
                  value={formData.yearOfStudy}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="1st Year">1st Year (Freshman)</option>
                  <option value="2nd Year">2nd Year (Sophomore)</option>
                  <option value="3rd Year">3rd Year (Junior)</option>
                  <option value="4th Year">4th Year (Senior)</option>
                  <option value="PG / Masters">PG / Research Scholar</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Registration Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="General Student">General Student Attendee</option>
                  <option value="Speaker">Student Speaker / Presenter</option>
                  <option value="Organizer">Student Core Organizer</option>
                  <option value="VIP">Faculty Nominee / VIP</option>
                </select>
              </div>
            </div>

            {/* Hackathon Squad Code */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-indigo-400" />
                  Hackathon Squad Code <span className="text-slate-500 font-normal">(Optional)</span>
                </span>
                <span className="text-[10px] text-slate-400">Team grouping</span>
              </label>
              <input
                type="text"
                name="squadCode"
                maxLength={8}
                value={formData.squadCode}
                onChange={handleChange}
                placeholder="e.g. SQUAD4"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase"
              />
            </div>

            <div className="p-3 bg-blue-950/40 border border-blue-800/40 rounded-xl text-[11px] text-blue-200/90 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Ventryx Anti-Spoof Protection:</strong> Requires verified institutional email and enforces compound unique index <code className="text-blue-300">(eventId + rollNumber)</code>.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || !isEmailVerified}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Cryptographically Signing Pass...
                </>
              ) : !isEmailVerified ? (
                <>Verify College Email Above to Unlock</>
              ) : (
                <>
                  Confirm RSVP &amp; Generate Ventryx Pass
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
