import React, { useState } from 'react';
import {
  Layers,
  ShieldCheck,
  Zap,
  Server,
  Database,
  Smartphone,
  Cpu,
  CheckCircle,
  BookOpen,
  QrCode,
  Lock
} from 'lucide-react';

export default function ArchitectureGuide() {
  const [activeTab, setActiveTab] = useState('SYSTEM_OVERVIEW');

  return (
    <div className="max-w-5xl mx-auto py-2 space-y-6">
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border border-blue-900/60 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-full text-xs font-semibold mb-3">
            <BookOpen className="w-3.5 h-3.5" />
            Ventryx System Architecture &amp; Product Blueprint
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Ventryx &mdash; Venue &bull; Entry &bull; Matrix
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl mt-2 leading-relaxed">
            Full-stack reference architecture covering role-based authentication, institutional Email OTP verification, seat capacity locks, HMAC-SHA256 QR pass issuance, and Railway HTTPS deployment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-blue-900/50">
          {[
            { id: 'SYSTEM_OVERVIEW', label: '1. Strategic & 3-Tier Arch' },
            { id: 'AUTH_RBAC', label: '2. Auth & RBAC Security' },
            { id: 'CRYPTO_QR', label: '3. Cryptographic JWT QR Flow' },
            { id: 'UI_UX_SPECS', label: '4. UI/UX Design Standards' },
            { id: 'OPS_CHECKLIST', label: '5. Railway & Event-Day Ops' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'SYSTEM_OVERVIEW' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              1. Four Core Operational Challenges Solved
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-900/70 border border-slate-700 rounded-xl">
                <h3 className="text-sm font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Accurate Headcount &amp; Venue Sizing
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Real-time registration numbers ensure faculty and student leads assign appropriately sized halls without violating safety capacities.
                </p>
              </div>
              <div className="p-4 bg-slate-900/70 border border-slate-700 rounded-xl">
                <h3 className="text-sm font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Budget &amp; Resource Optimization
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Locks exact attendee headcounts for food packets, refreshments, printed lanyards, swag kits, and workshop lab seats.
                </p>
              </div>
              <div className="p-4 bg-slate-900/70 border border-slate-700 rounded-xl">
                <h3 className="text-sm font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Institutional Access Control &amp; Security
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Validates bona fide students via Email OTP, uppercase roll number formatting, and compound unique indexing.
                </p>
              </div>
              <div className="p-4 bg-slate-900/70 border border-slate-700 rounded-xl">
                <h3 className="text-sm font-bold text-blue-300 flex items-center gap-1.5 mb-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  Automated Check-In &amp; Multi-Checkpoint Logs
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Uses one cryptographic QR pass across Main Gate entry, Lunch distribution, Swag bags, and Workshop rooms.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-400" />
              Ventryx Unified Three-Tier Architecture
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-900 border-2 border-blue-600/50 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-blue-400 uppercase">Tier 1: Client</span>
                  <Smartphone className="w-4 h-4 text-blue-400" />
                </div>
                <h3 className="text-sm font-bold text-white">React.js + Auth Context</h3>
                <ul className="text-xs text-slate-300 mt-2 space-y-1.5 list-disc list-inside">
                  <li>Student RSVP with inline 6-digit OTP</li>
                  <li>Airline Boarding Pass PNG exporter</li>
                  <li>Role-gated Volunteer QR Scanner</li>
                  <li>Admin Live Occupancy &amp; Staff UI</li>
                </ul>
              </div>
              <div className="p-4 bg-slate-900 border-2 border-indigo-600/50 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase">Tier 2: API</span>
                  <Server className="w-4 h-4 text-indigo-400" />
                </div>
                <h3 className="text-sm font-bold text-white">Node.js / Express + RBAC</h3>
                <ul className="text-xs text-slate-300 mt-2 space-y-1.5 list-disc list-inside">
                  <li>Separated Auth &amp; Pass JWT secrets</li>
                  <li>Crypto scrypt password hashing</li>
                  <li>Capacity lock &amp; waitlist promotion</li>
                  <li>Serves unified static build on Railway</li>
                </ul>
              </div>
              <div className="p-4 bg-slate-900 border-2 border-emerald-600/50 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase">Tier 3: Storage</span>
                  <Database className="w-4 h-4 text-emerald-400" />
                </div>
                <h3 className="text-sm font-bold text-white">MongoDB + Local Adapter</h3>
                <ul className="text-xs text-slate-300 mt-2 space-y-1.5 list-disc list-inside">
                  <li>Compound unique <code className="text-emerald-300">(eventId + rollNumber)</code></li>
                  <li>Users collection (ADMIN / VOLUNTEER / STUDENT)</li>
                  <li>MongoDB Atlas / Railway Mongo ready</li>
                  <li>Zero-dependency local fallback</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'AUTH_RBAC' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              Hybrid Authentication &amp; Role-Based Access Control (RBAC)
            </h2>
            <p className="text-xs text-slate-300 mb-5 leading-relaxed">
              Ventryx isolates authentication session tokens (<code className="text-blue-300">type: AUTH_SESSION</code>) from entry pass QR tokens (<code className="text-emerald-300">type: EVENT_PASS</code>) using distinct secrets so a QR pass can never be used as an API bearer token.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-900 border border-slate-700 rounded-xl">
                <span className="text-[10px] font-mono font-bold text-blue-400 uppercase">STUDENT Role</span>
                <h3 className="text-sm font-bold text-white mt-1">Email OTP + Account Login</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Passwordless 6-digit OTP (5-min TTL) verifies <code className="text-blue-300">@college.edu</code> ownership before pass issuance. Can view &amp; cancel only their own pass.
                </p>
              </div>
              <div className="p-4 bg-slate-900 border border-emerald-700/50 rounded-xl">
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase">VOLUNTEER Role</span>
                <h3 className="text-sm font-bold text-white mt-1">Gate Matrix Operations</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Unlocks the camera Gate Scanner (<code className="text-emerald-300">/api/tickets/check-in</code>) and manual fallback lookup without exposing bulk attendee admin actions.
                </p>
              </div>
              <div className="p-4 bg-slate-900 border border-indigo-700/50 rounded-xl">
                <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase">ADMIN Role</span>
                <h3 className="text-sm font-bold text-white mt-1">Organizer Command Center</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Full access to Live Analytics, attendee registry search, RSVP cancellations, demo reset, and provisioning new Volunteer accounts.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'CRYPTO_QR' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Cryptographic JWT Pass Pipeline
            </h2>
            <p className="text-xs text-slate-300 mb-6">
              Each QR code encodes a signed JSON Web Token rather than plain text roll numbers, preventing external QR generator spoofing.
            </p>
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 bg-slate-900 rounded-xl border border-slate-700">
                <span className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">1</span>
                <div>
                  <h3 className="text-sm font-bold text-white">Payload Signing</h3>
                  <pre className="mt-2 p-2 bg-slate-950 rounded border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto">
{`const passToken = jwt.sign(
  { type: 'EVENT_PASS', eventId, rollNumber, collegeEmail, fallbackCode },
  PASS_JWT_SECRET,
  { expiresIn: '7d' }
);`}
                  </pre>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4 bg-slate-900 rounded-xl border border-slate-700">
                <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0">2</span>
                <div>
                  <h3 className="text-sm font-bold text-white">Atomic Checkpoint Verification</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Scanner verifies signature, checks status (<code className="text-emerald-300">CONFIRMED</code>), and logs per-checkpoint timestamps to prevent duplicate screenshot sharing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'UI_UX_SPECS' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-blue-400" />
              Boarding Pass Visual Spec &amp; 2-Second Scanner Rule
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-950/60 border-2 border-emerald-500/50 rounded-xl">
                <span className="text-xs font-bold text-emerald-300 uppercase block mb-1">Green Banner</span>
                <h3 className="text-sm font-black text-white">VERIFIED &mdash; ALLOW ENTRY</h3>
                <p className="text-xs text-emerald-200/80 mt-1">
                  18pt student details + haptic feedback (<code className="text-white">navigator.vibrate(200)</code>).
                </p>
              </div>
              <div className="p-4 bg-amber-950/60 border-2 border-amber-500/50 rounded-xl">
                <span className="text-xs font-bold text-amber-300 uppercase block mb-1">Amber Banner</span>
                <h3 className="text-sm font-black text-white">DUPLICATE &mdash; ALREADY USED</h3>
                <p className="text-xs text-amber-200/80 mt-1">
                  Displays exact previous scan timestamp to stop pass screenshot sharing.
                </p>
              </div>
              <div className="p-4 bg-rose-950/60 border-2 border-rose-500/50 rounded-xl">
                <span className="text-xs font-bold text-rose-300 uppercase block mb-1">Red Banner</span>
                <h3 className="text-sm font-black text-white">INVALID PASS</h3>
                <p className="text-xs text-rose-200/80 mt-1">
                  Flags tampered signatures, cancelled tickets, or waitlisted signups.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'OPS_CHECKLIST' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl">
            <h2 className="text-base font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" />
              Railway Deployment &amp; Event-Day Operations Checklist
            </h2>
            <div className="space-y-4">
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-700 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">Railway HTTPS &amp; Mobile Camera Permissions</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Railway automatically serves Ventryx over <code className="text-emerald-300">https://</code>, satisfying mobile Chrome/Safari <code className="text-blue-300">getUserMedia</code> requirements for volunteer camera scanning.
                  </p>
                </div>
              </div>
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-700 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">Persistent MongoDB Connection on Railway</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Attach Railway&apos;s MongoDB plugin or MongoDB Atlas via <code className="text-blue-300">MONGO_URI</code> so passes and user accounts persist across container restarts.
                  </p>
                </div>
              </div>
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-700 flex items-start gap-3">
                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-white">Gate Lighting &amp; 100% Brightness Signage</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Display signs 5m before gates instructing students to open their PNG pass at 100% screen brightness.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
