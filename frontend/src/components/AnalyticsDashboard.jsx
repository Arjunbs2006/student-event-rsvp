import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import RoleGateCard from './RoleGateCard';
import {
  Users,
  CheckCircle2,
  Clock,
  Building,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Search,
  RefreshCw,
  Utensils,
  Gift,
  DoorOpen,
  RotateCcw,
  UserPlus
} from 'lucide-react';

function AnalyticsDashboardInner() {
  const { authFetch } = useAuth();
  const [statsData, setStatsData] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [actionMessage, setActionMessage] = useState(null);

  // New Volunteer creation form
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', role: 'VOLUNTEER' });
  const [creatingStaff, setCreatingStaff] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, listRes, usersRes] = await Promise.all([
        authFetch('/api/events/TECHFEST-2026/stats'),
        authFetch('/api/tickets/list'),
        authFetch('/api/auth/users')
      ]);

      const statsJson = await statsRes.json();
      const listJson = await listRes.json();
      const usersJson = await usersRes.json();

      if (statsJson.success) setStatsData(statsJson);
      if (listJson.success) setAttendees(listJson.attendees);
      if (usersJson.success) {
        setStaffList(usersJson.users.filter(u => ['ADMIN', 'VOLUNTEER'].includes(u.role)));
      }
    } catch (err) {
      console.error('Failed to load analytics data:', err);
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 8000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleManualCheckIn = async (rollNumber) => {
    try {
      const res = await authFetch('/api/tickets/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fallbackCode: rollNumber, checkpoint: 'MAIN_GATE' })
      });
      const data = await res.json();
      setActionMessage({
        type: data.status === 'VERIFIED' ? 'success' : 'warn',
        text: `${data.message} for ${rollNumber}`
      });
      fetchData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  const handleCancelRsvp = async (rollNumber) => {
    if (!window.confirm(`Cancel RSVP for ${rollNumber}? This will automatically promote the first waitlisted student.`)) {
      return;
    }
    try {
      const res = await authFetch('/api/tickets/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rollNumber })
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: 'success',
          text: `RSVP cancelled. ${data.promotedStudent ? `Waitlisted student "${data.promotedStudent}" promoted & issued a seat!` : 'No waitlisted students in queue.'}`
        });
        fetchData();
        setTimeout(() => setActionMessage(null), 5000);
      }
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset Ventryx demo dataset to initial state?')) return;
    try {
      const res = await authFetch('/api/tickets/reset-demo', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setActionMessage({ type: 'success', text: 'Demo registrations and check-ins reset successfully!' });
        fetchData();
        setTimeout(() => setActionMessage(null), 4000);
      }
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setCreatingStaff(true);
    try {
      const res = await authFetch('/api/auth/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStaff)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setActionMessage({ type: 'success', text: data.message });
      setNewStaff({ name: '', email: '', password: '', role: 'VOLUNTEER' });
      fetchData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err) {
      setActionMessage({ type: 'error', text: err.message });
    } finally {
      setCreatingStaff(false);
    }
  };

  const filteredAttendees = attendees.filter(a => {
    const matchesSearch =
      a.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.collegeEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.fallbackCode && a.fallbackCode.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'CHECKED_IN' && a.isCheckedIn) ||
      (statusFilter === 'NOT_CHECKED_IN' && !a.isCheckedIn && a.status === 'CONFIRMED') ||
      a.status === statusFilter;

    const matchesDept = deptFilter === 'ALL' || a.department === deptFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  const stats = statsData ? statsData.stats : null;
  const event = statsData ? statsData.event : null;

  return (
    <div className="max-w-6xl mx-auto py-2 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-black text-white">Ventryx Live Occupancy &amp; Operations</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time gate telemetry &bull; {event?.title || 'TECHFEST-2026'} &bull; {event?.venue}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            className="p-2.5 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 transition text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleResetDemo}
            className="p-2.5 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/50 rounded-xl text-indigo-300 transition text-xs font-semibold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </div>

      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold transition-all ${
            actionMessage.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
              : actionMessage.type === 'warn'
              ? 'bg-amber-950/80 border-amber-500/40 text-amber-200'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-200'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Hall Capacity</span>
            <Building className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-white font-mono">
            {stats ? stats.maxCapacity : '300'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Max auditorium fire code limit
          </div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Confirmed RSVPs</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-indigo-300 font-mono">
            {stats ? stats.registeredCount : '0'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
            <span className="text-amber-400 font-semibold">{stats?.remainingSeats} seats left</span>
            <span>({stats?.fillPercentage}% full)</span>
          </div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Gate Verified</span>
            <DoorOpen className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-400 font-mono">
            {stats ? stats.checkedInCount : '0'}
          </div>
          <div className="text-[11px] text-emerald-300/80 mt-1">
            {stats?.attendanceRate}% attendance rate
          </div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Waitlist Queue</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 font-mono">
            {stats ? stats.waitlistCount : '0'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Auto-promoted on cancellation
          </div>
        </div>
      </div>

      {/* Checkpoint & Department Grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400" />
              Checkpoint Station Throughput
            </h3>
            <span className="text-[11px] text-slate-400">Multi-Checkpoint Logs</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'MAIN_GATE', title: 'Main Gate Entry', count: stats?.checkpointCounts?.MAIN_GATE || 0, icon: DoorOpen, color: 'text-emerald-400 border-emerald-500/30 bg-emerald-950/40' },
              { id: 'LUNCH_DAY1', title: 'Lunch Vouchers', count: stats?.checkpointCounts?.LUNCH_DAY1 || 0, icon: Utensils, color: 'text-amber-400 border-amber-500/30 bg-amber-950/40' },
              { id: 'SWAG_BAG', title: 'Swag & Kit Bag', count: stats?.checkpointCounts?.SWAG_BAG || 0, icon: Gift, color: 'text-indigo-400 border-indigo-500/30 bg-indigo-950/40' },
              { id: 'WORKSHOP_A', title: 'Workshop Track A', count: stats?.checkpointCounts?.WORKSHOP_A || 0, icon: Building, color: 'text-sky-400 border-sky-500/30 bg-sky-950/40' }
            ].map(cp => {
              const Icon = cp.icon;
              return (
                <div key={cp.id} className={`p-3.5 rounded-xl border ${cp.color}`}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span>{cp.title}</span>
                    <Icon className="w-4 h-4 opacity-80" />
                  </div>
                  <div className="text-2xl font-black font-mono">{cp.count}</div>
                  <div className="text-[10px] opacity-70 mt-0.5">Scanned passes</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              Department Enrollment Breakdown
            </h3>
            <span className="text-[11px] text-slate-400">Institutional Mix</span>
          </div>

          <div className="space-y-3">
            {stats && stats.departmentBreakdown && Object.keys(stats.departmentBreakdown).length > 0 ? (
              Object.entries(stats.departmentBreakdown).map(([dept, count]) => {
                const pct = stats.registeredCount > 0 ? Math.round((count / stats.registeredCount) * 100) : 0;
                return (
                  <div key={dept}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-slate-300">{dept}</span>
                      <span className="text-slate-400 font-mono">{count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-700">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-400 py-4 text-center">No registration data recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Staff & Volunteer Access Control */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 mb-4 border-b border-slate-700">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              Volunteer &amp; Admin Staff Provisioning
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Authorized staff members ({staffList.length} active) who can unlock Gate Scanners
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {staffList.map(s => (
              <span key={s._id} className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-lg text-[11px] font-mono text-slate-300">
                {s.email} <strong className={s.role === 'ADMIN' ? 'text-indigo-400' : 'text-emerald-400'}>({s.role})</strong>
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleCreateStaff} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            required
            placeholder="Staff Name"
            value={newStaff.name}
            onChange={e => setNewStaff(p => ({ ...p, name: e.target.value }))}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
          />
          <input
            type="email"
            required
            placeholder="staff@ventryx.edu"
            value={newStaff.email}
            onChange={e => setNewStaff(p => ({ ...p, email: e.target.value.toLowerCase().trim() }))}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (6+ chars)"
            value={newStaff.password}
            onChange={e => setNewStaff(p => ({ ...p, password: e.target.value }))}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
          />
          <select
            value={newStaff.role}
            onChange={e => setNewStaff(p => ({ ...p, role: e.target.value }))}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
          >
            <option value="VOLUNTEER">VOLUNTEER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <button
            type="submit"
            disabled={creatingStaff}
            className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
          >
            {creatingStaff ? 'Adding...' : 'Add Staff'}
          </button>
        </form>
      </div>

      {/* Attendee Registry Table */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-700">
          <div>
            <h3 className="text-base font-bold text-white">Attendee Registry &amp; Access Control</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live status, compound index verification &amp; quick gate actions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, roll..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="py-1.5 px-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="CHECKED_IN">Checked In</option>
              <option value="NOT_CHECKED_IN">Pending Check-in</option>
              <option value="WAITLISTED">Waitlisted</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="py-1.5 px-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-300 focus:outline-none"
            >
              <option value="ALL">All Depts</option>
              <option value="CSE">CSE</option>
              <option value="IT">IT</option>
              <option value="AIDS">AIDS</option>
              <option value="ECE">ECE</option>
              <option value="MECH">MECH</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Roll Number</th>
                <th className="py-2.5 px-3">Dept / Year</th>
                <th className="py-2.5 px-3">Fallback Code</th>
                <th className="py-2.5 px-3">Gate Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredAttendees.length > 0 ? (
                filteredAttendees.map((att) => (
                  <tr key={att._id} className="hover:bg-slate-900/40 transition">
                    <td className="py-2.5 px-3 font-semibold text-white">
                      {att.studentName}
                      <span className="block text-[10px] text-slate-400 font-mono font-normal">
                        {att.collegeEmail}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-blue-300">
                      {att.rollNumber}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {att.department}
                      <span className="text-[10px] text-slate-400 block">{att.yearOfStudy || '3rd Year'}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-amber-300">
                      {att.fallbackCode}
                    </td>
                    <td className="py-2.5 px-3">
                      {att.status === 'CANCELLED' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950 text-rose-400 border border-rose-800">
                          CANCELLED
                        </span>
                      ) : att.status === 'WAITLISTED' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-950 text-amber-400 border border-amber-800">
                          WAITLISTED
                        </span>
                      ) : att.isCheckedIn ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1 w-fit">
                          <CheckCircle2 className="w-3 h-3" />
                          CHECKED IN
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                          CONFIRMED
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!att.isCheckedIn && att.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleManualCheckIn(att.rollNumber)}
                            className="p-1 px-2 bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 rounded text-[10px] font-bold text-emerald-300 transition"
                          >
                            Check-In
                          </button>
                        )}
                        {att.status === 'CONFIRMED' && (
                          <button
                            onClick={() => handleCancelRsvp(att.rollNumber)}
                            className="p-1 px-2 bg-rose-950 hover:bg-rose-900 border border-rose-800 rounded text-[10px] font-bold text-rose-400 transition"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No matching attendees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsDashboard() {
  return (
    <RoleGateCard
      allowedRoles={['ADMIN']}
      title="Ventryx Organizer Command Center"
      description="Live occupancy telemetry, attendee registries, and staff provisioning require an Admin Organizer session."
    >
      <AnalyticsDashboardInner />
    </RoleGateCard>
  );
}
