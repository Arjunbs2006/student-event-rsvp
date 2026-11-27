import React, { useEffect, useState, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { useAuth } from '../context/AuthContext';
import RoleGateCard from './RoleGateCard';
import {
  Camera,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RotateCw,
  Hash,
  Sparkles
} from 'lucide-react';

function GateScannerInner() {
  const { authFetch, user } = useAuth();
  const [scanResult, setScanResult] = useState(null);
  const [checkpoint, setCheckpoint] = useState('MAIN_GATE');
  const [manualCode, setManualCode] = useState('');
  const [manualLoading, setManualLoading] = useState(false);
  const [scanHistory, setScanHistory] = useState([]);
  const [countdown, setCountdown] = useState(2.5);
  const scannerRef = useRef(null);
  const resumeTimerRef = useRef(null);
  const countdownIntervalRef = useRef(null);

  useEffect(() => {
    let html5QrcodeScanner = null;

    try {
      html5QrcodeScanner = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 260, height: 260 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true
        },
        false
      );
      scannerRef.current = html5QrcodeScanner;

      html5QrcodeScanner.render(
        async (decodedText) => {
          handlePassVerification(decodedText, null);
        },
        () => {}
      );
    } catch (err) {
      console.warn('Camera scanner initialization notice:', err);
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
      }
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [checkpoint]);

  const handlePassVerification = async (passToken, fallbackCode) => {
    if (scannerRef.current && scannerRef.current.pause) {
      try { scannerRef.current.pause(true); } catch (e) {}
    }

    setCountdown(2.5);

    try {
      const res = await authFetch('/api/tickets/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passToken: passToken || undefined,
          fallbackCode: fallbackCode || undefined,
          checkpoint
        })
      });

      const data = await res.json();
      setScanResult(data);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (data.status === 'VERIFIED') {
          navigator.vibrate(200);
        } else if (data.status === 'ALREADY_USED') {
          navigator.vibrate([150, 100, 150]);
        } else {
          navigator.vibrate([300, 100, 300]);
        }
      }

      setScanHistory(prev => [
        {
          id: Math.random().toString(36).substring(2, 8),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          status: data.status,
          studentName: data.student ? data.student.studentName : 'Unrecognized Student',
          rollNumber: data.student ? data.student.rollNumber : (fallbackCode || 'Unknown'),
          checkpoint
        },
        ...prev.slice(0, 14)
      ]);
    } catch (err) {
      setScanResult({
        status: 'ERROR',
        message: 'Network connection failure while contacting Ventryx controller: ' + err.message
      });
    }

    let timeLeft = 2.5;
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      timeLeft -= 0.1;
      setCountdown(Math.max(0, parseFloat(timeLeft.toFixed(1))));
    }, 100);

    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      setScanResult(null);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
      if (scannerRef.current && scannerRef.current.resume) {
        try { scannerRef.current.resume(); } catch (e) {}
      }
    }, 2500);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    setManualLoading(true);
    handlePassVerification(null, manualCode.trim());
    setManualCode('');
    setManualLoading(false);
  };

  const runSimulatorTest = async (type) => {
    if (type === 'VALID') {
      try {
        const res = await authFetch('/api/tickets/lookup?query=23EC088');
        const data = await res.json();
        if (data.success && data.ticket) {
          handlePassVerification(data.ticket.passToken, null);
        } else {
          handlePassVerification(null, '23EC088');
        }
      } catch (e) {
        handlePassVerification(null, '23EC088');
      }
    } else if (type === 'DUPLICATE') {
      try {
        const res = await authFetch('/api/tickets/lookup?query=22CS104');
        const data = await res.json();
        if (data.success && data.ticket) {
          handlePassVerification(data.ticket.passToken, null);
        } else {
          handlePassVerification(null, '22CS104');
        }
      } catch (e) {
        handlePassVerification(null, '22CS104');
      }
    } else if (type === 'TAMPERED') {
      const fakeTamperedToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJldmVudElkIjoiVEVDSEZFU1QtMjAyNiIsInJvbGxOdW1iZXIiOiJGRkZBRkExMDAifQ.INVALID_SIGNATURE_TAMPERED';
      handlePassVerification(fakeTamperedToken, null);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-2">
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-4 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-white">Ventryx Gate Matrix Scanner</h2>
              <p className="text-[10px] text-slate-400">Operator: {user?.name} ({user?.role})</p>
            </div>
          </div>
          <span className="text-[11px] font-mono font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            2-Second Rule Active
          </span>
        </div>

        <div>
          <label className="block text-[11px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">
            Select Active Checkpoint Station:
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { id: 'MAIN_GATE', label: 'Main Gate', desc: 'Auditorium Entry' },
              { id: 'LUNCH_DAY1', label: 'Lunch Voucher', desc: 'Food Court' },
              { id: 'SWAG_BAG', label: 'Swag & Kits', desc: 'Welcome Desk' },
              { id: 'WORKSHOP_A', label: 'Workshop A', desc: 'Lab Track' }
            ].map(station => (
              <button
                key={station.id}
                type="button"
                onClick={() => setCheckpoint(station.id)}
                className={`py-2 px-2.5 rounded-xl text-left border transition-all ${
                  checkpoint === station.id
                    ? 'bg-blue-600 text-white border-blue-400 shadow-md shadow-blue-500/20'
                    : 'bg-slate-900/60 text-slate-300 border-slate-700 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold truncate">{station.label}</div>
                <div className="text-[10px] opacity-80 truncate">{station.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Scanner Container */}
      <div className="relative bg-slate-900 border-2 border-slate-700 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-4 bg-slate-950 flex flex-col items-center justify-center min-h-[320px]">
          <div id="qr-reader" className="w-full max-w-sm rounded-xl overflow-hidden shadow-lg border border-slate-700/50"></div>

          <div className="flex items-center justify-center gap-2 mt-3 text-xs text-slate-400">
            <RotateCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
            <span>Center Ventryx QR pass inside viewfinder for 2-second capture</span>
          </div>
        </div>

        {/* Full-Screen Color-Coded Status Overlays */}
        {scanResult && (
          <div
            className={`absolute inset-0 z-30 flex flex-col justify-between p-6 text-white transition-all duration-300 animate-fade-in ${
              scanResult.status === 'VERIFIED'
                ? 'bg-emerald-900/95 border-4 border-emerald-400 backdrop-blur-md'
                : scanResult.status === 'ALREADY_USED'
                ? 'bg-amber-900/95 border-4 border-amber-400 backdrop-blur-md'
                : 'bg-rose-950/95 border-4 border-rose-500 backdrop-blur-md'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/20 pb-3">
              <span className="text-xs uppercase font-mono font-bold tracking-wider text-white/90">
                Checkpoint: {checkpoint}
              </span>
              <span className="text-xs font-mono font-bold bg-black/40 px-3 py-1 rounded-full border border-white/20">
                Auto-Resuming in {countdown}s
              </span>
            </div>

            <div className="my-auto text-center py-4">
              {scanResult.status === 'VERIFIED' && (
                <div>
                  <div className="inline-flex p-4 bg-emerald-500/20 text-emerald-200 rounded-full mb-3 ring-8 ring-emerald-400/20">
                    <CheckCircle2 className="w-16 h-16 text-emerald-300" />
                  </div>
                  <div className="text-2xl font-black uppercase tracking-wider text-emerald-100">
                    VERIFIED &mdash; ALLOW ENTRY
                  </div>
                  <div className="text-3xl font-black text-white mt-3 font-sans">
                    {scanResult.student?.studentName}
                  </div>
                  <div className="mt-2 text-xl font-mono font-bold text-emerald-200">
                    {scanResult.student?.rollNumber} &bull; {scanResult.student?.department}
                  </div>
                  <div className="mt-2 inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-bold uppercase tracking-wider">
                    {scanResult.student?.category || 'Student'}
                  </div>
                </div>
              )}

              {scanResult.status === 'ALREADY_USED' && (
                <div>
                  <div className="inline-flex p-4 bg-amber-500/20 text-amber-200 rounded-full mb-3 ring-8 ring-amber-400/20">
                    <AlertTriangle className="w-16 h-16 text-amber-300" />
                  </div>
                  <div className="text-xl font-black uppercase tracking-wider text-amber-200">
                    DUPLICATE &mdash; ALREADY CHECKED IN
                  </div>
                  <div className="mt-2 text-sm text-amber-100 bg-black/30 p-2.5 rounded-lg border border-amber-400/30 font-mono">
                    Previously Scanned at {scanResult.checkedInAt || 'Earlier'}
                  </div>
                  <div className="text-2xl font-bold text-white mt-3">
                    {scanResult.student?.studentName} ({scanResult.student?.rollNumber})
                  </div>
                  <div className="text-xs text-amber-200 mt-1">
                    Suspected screenshot pass sharing. Refuse duplicate entry.
                  </div>
                </div>
              )}

              {scanResult.status !== 'VERIFIED' && scanResult.status !== 'ALREADY_USED' && (
                <div>
                  <div className="inline-flex p-4 bg-rose-500/20 text-rose-200 rounded-full mb-3 ring-8 ring-rose-400/20">
                    <XCircle className="w-16 h-16 text-rose-400" />
                  </div>
                  <div className="text-2xl font-black uppercase tracking-wider text-rose-200">
                    INVALID PASS &mdash; DENY ENTRY
                  </div>
                  <div className="text-sm text-rose-100 bg-black/30 p-3 rounded-lg border border-rose-400/30 mt-3">
                    {scanResult.message || 'Cryptographic signature mismatch. Forged or expired pass.'}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-white/20">
              <button
                onClick={() => {
                  setScanResult(null);
                  if (scannerRef.current && scannerRef.current.resume) {
                    try { scannerRef.current.resume(); } catch (e) {}
                  }
                }}
                className="w-full py-2.5 bg-white/20 hover:bg-white/30 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition"
              >
                Scan Next Student Immediately
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manual Code Fallback Lookup */}
      <div className="mt-4 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
        <div className="flex items-center gap-2 mb-2">
          <Hash className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Cracked Screen / Manual Fallback Lookup
          </h3>
        </div>
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <input
            type="text"
            placeholder="Enter Fallback Hash (e.g. VX26-89A4) or Roll Number"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono font-bold text-white placeholder-slate-500 uppercase focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            type="submit"
            disabled={manualLoading || !manualCode.trim()}
            className="py-2 px-4 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
          >
            Verify
          </button>
        </form>
      </div>

      {/* Test Simulator Bar */}
      <div className="mt-4 bg-slate-900 border border-indigo-900/50 rounded-2xl p-4 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Scanner Simulation Presets (Quick Demo)
          </span>
          <span className="text-[10px] text-slate-400">1-click test scenarios</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => runSimulatorTest('VALID')}
            className="py-2 px-2 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-600/40 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Test Valid Pass
          </button>
          <button
            type="button"
            onClick={() => runSimulatorTest('DUPLICATE')}
            className="py-2 px-2 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-600/40 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Test Duplicate Pass
          </button>
          <button
            type="button"
            onClick={() => runSimulatorTest('TAMPERED')}
            className="py-2 px-2 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-600/40 rounded-xl text-[11px] font-bold transition flex items-center justify-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            Test Forged / Fake QR
          </button>
        </div>
      </div>

      {/* Live Gate Audit Trail */}
      {scanHistory.length > 0 && (
        <div className="mt-4 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-700/60">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-400" />
              Live Check-In Activity Feed
            </h3>
            <span className="text-[10px] font-mono text-slate-400">{scanHistory.length} recent scans</span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {scanHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-900/70 border border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      item.status === 'VERIFIED'
                        ? 'bg-emerald-400'
                        : item.status === 'ALREADY_USED'
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span className="font-semibold text-slate-200 truncate">{item.studentName}</span>
                  <span className="font-mono text-slate-400 text-[10px]">({item.rollNumber})</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[10px] font-mono text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-900">
                    {item.checkpoint}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">{item.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function GateScanner() {
  return (
    <RoleGateCard
      allowedRoles={['VOLUNTEER', 'ADMIN']}
      title="Ventryx Gate Scanner Access"
      description="Only authorized Gate Volunteers and Event Organizers can verify passes and record check-ins."
    >
      <GateScannerInner />
    </RoleGateCard>
  );
}
