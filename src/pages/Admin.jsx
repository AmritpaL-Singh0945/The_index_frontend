import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Crown,
  Flag,
  FolderKanban,
  Hash,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  VolumeX
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';

const MUTE_OPTIONS = [
  { label: '30m', value: '30m' },
  { label: '6h', value: '6h' },
  { label: '24h', value: '24h' },
  { label: '7d', value: '7d' }
];

export default function Admin() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [accessState, setAccessState] = useState('loading'); // 'loading' | 'granted' | 'denied'
  const [myRole, setMyRole] = useState('user');
  const [aiEnabled, setAiEnabled] = useState(false);
  const [stats, setStats] = useState(null);

  const [tab, setTab] = useState('users'); // 'users' | 'reports'
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [reports, setReports] = useState([]);
  const [reportFilter, setReportFilter] = useState('open');
  const [channels, setChannels] = useState([]);
  const [busyId, setBusyId] = useState(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/overview');
      if (res.status === 403) {
        setAccessState('denied');
        return false;
      }
      if (res.ok) {
        const data = await res.json();
        setMyRole(data.myRole);
        setAiEnabled(Boolean(data.aiModerationConfigured));
        setStats(data.stats);
        setAccessState('granted');
        return true;
      }
      setAccessState('denied');
      return false;
    } catch {
      showToast('Failed to reach admin API.', 'error');
      setAccessState('denied');
      return false;
    }
  }, [showToast]);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (userSearch.trim()) params.set('q', userSearch.trim());
      if (roleFilter) params.set('role', roleFilter);
      const res = await apiFetch(`/api/admin/users?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch {
      showToast('Could not load users.', 'error');
    }
  }, [userSearch, roleFilter, showToast]);

  const loadReports = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/admin/reports?status=${reportFilter}`);
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch {
      showToast('Could not load reports.', 'error');
    }
  }, [reportFilter, showToast]);

  const loadChannels = useCallback(async () => {
    try {
      const res = await apiFetch('/api/channels/admin/all');
      if (res.ok) {
        const data = await res.json();
        setChannels(data.channels || []);
      }
    } catch {
      showToast('Could not load channels.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await apiFetch('/api/admin/overview');
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setMyRole(data.myRole);
          setAiEnabled(Boolean(data.aiModerationConfigured));
          setStats(data.stats);
          setAccessState('granted');
        } else {
          setAccessState('denied');
        }
      } catch {
        if (active) {
          showToast('Failed to reach admin API.', 'error');
          setAccessState('denied');
        }
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [showToast]);

  useEffect(() => {
    if (accessState !== 'granted') return undefined;
    const t = setTimeout(() => {
      loadUsers();
    }, userSearch ? 200 : 0);
    return () => clearTimeout(t);
  }, [accessState, loadUsers, userSearch]);

  useEffect(() => {
    if (accessState !== 'granted') return undefined;
    let active = true;
    const initReports = async () => {
      try {
        const res = await apiFetch(`/api/admin/reports?status=${reportFilter}`);
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setReports(data.reports || []);
        }
      } catch {
        if (active) showToast('Could not load reports.', 'error');
      }
    };
    initReports();
    return () => {
      active = false;
    };
  }, [accessState, reportFilter, showToast]);

  useEffect(() => {
    if (accessState !== 'granted') return undefined;
    let active = true;
    const initChannels = async () => {
      try {
        const res = await apiFetch('/api/channels/admin/all');
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setChannels(data.channels || []);
        }
      } catch {
        if (active) showToast('Could not load channels.', 'error');
      }
    };
    initChannels();
    return () => {
      active = false;
    };
  }, [accessState, showToast]);

  const handleMute = async (user, duration) => {
    setBusyId(user._id);
    try {
      const res = await apiFetch(`/api/admin/users/${user._id}/mute`, {
        method: 'POST',
        body: JSON.stringify({ duration })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, 'success');
        loadUsers();
        loadOverview();
      } else {
        showToast(data.message || 'Could not update mute.', 'error');
      }
    } catch {
      showToast('Server error updating mute.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (user, nextRole) => {
    const label = nextRole === 'coadmin' ? `appoint @${user.username} as Co-Admin` : `remove Co-Admin from @${user.username}`;
    if (!window.confirm(`Are you sure you want to ${label}?`)) return;

    setBusyId(user._id);
    try {
      const res = await apiFetch(`/api/admin/users/${user._id}/role`, {
        method: 'POST',
        body: JSON.stringify({ role: nextRole })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, 'success');
        loadUsers();
        loadOverview();
      } else {
        showToast(data.message || 'Could not update role.', 'error');
      }
    } catch {
      showToast('Server error updating role.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Permanently remove @${user.username} and delete all their Vault posts? This cannot be undone.`)) {
      return;
    }
    setBusyId(user._id);
    try {
      const res = await apiFetch(`/api/admin/users/${user._id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, 'info');
        loadUsers();
        loadOverview();
        loadReports();
      } else {
        showToast(data.message || 'Could not remove user.', 'error');
      }
    } catch {
      showToast('Server error removing user.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReportAction = async (report, action) => {
    setBusyId(report._id);
    try {
      const res = await apiFetch(`/api/admin/reports/${report._id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, action === 'restore' ? 'success' : 'info');
        loadReports();
        loadOverview();
      } else {
        showToast(data.message || 'Could not process report.', 'error');
      }
    } catch {
      showToast('Server error processing report.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleChannelDecision = async (channel, decision) => {
    setBusyId(channel._id);
    try {
      const res = await apiFetch(`/api/channels/admin/${channel._id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, decision === 'approve' ? 'success' : 'info');
        loadChannels();
      } else {
        showToast(data.message || 'Could not update channel.', 'error');
      }
    } catch {
      showToast('Server error updating channel.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteChannel = async (channel) => {
    if (!window.confirm(`Delete #${channel.name}?`)) return;
    setBusyId(channel._id);
    try {
      const res = await apiFetch(`/api/channels/admin/${channel._id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message, 'info');
        loadChannels();
      } else {
        showToast(data.message || 'Could not delete channel.', 'error');
      }
    } catch {
      showToast('Server error deleting channel.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (accessState === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen font-mono text-base font-bold bg-canvas">
        Verifying admin clearance...
      </div>
    );
  }

  if (accessState === 'denied') {
    return (
      <div className="flex flex-col min-h-screen bg-canvas text-black">
        <Navbar />
        <main className="flex items-center justify-center flex-grow p-6">
          <div className="max-w-md w-full p-8 bg-white rounded-3xl nb-card text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-red-200 border-[3px] border-black rounded-2xl flex items-center justify-center">
              <ShieldAlert className="w-8 h-8" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold mb-2">Restricted Area</h1>
            <p className="text-sm font-medium text-gray-600 mb-6">
              This panel is strictly for the Main Admin and appointed Co-Admins.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime"
            >
              Back to HQ
            </button>
          </div>
        </main>
      </div>
    );
  }

  const isOwner = myRole === 'owner';

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {/* HEADER */}
        <div className="p-6 mb-7 bg-dark-grid text-white border-[4px] border-black rounded-3xl shadow-[8px_8px_0_0_#FFE600] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 font-mono text-[10px] font-bold uppercase bg-[#FFE600] text-black rounded-full">
                {isOwner ? <Crown className="w-3.5 h-3.5" strokeWidth={2.5} /> : <Shield className="w-3.5 h-3.5" strokeWidth={2.5} />}
                {isOwner ? 'Main Admin Control' : 'Co-Admin Control'}
              </div>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 font-mono text-[10px] font-bold uppercase rounded-full ${
                  aiEnabled ? 'bg-[#A3E635] text-black' : 'bg-white/15 text-gray-300 border border-white/25'
                }`}
              >
                <Shield className="w-3 h-3" strokeWidth={2.5} />
                {aiEnabled ? 'AI Username Shield: Active' : 'AI Username Shield: Local Only'}
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Admin Panel.</h1>
            <p className="mt-1 text-sm text-gray-400">
              {isOwner
                ? 'Manage all users, appoint Co-Admins, mute spammers, and moderate flagged public posts.'
                : 'Review flagged public posts and mute spammers. Only the Main Admin can manage roles or remove users.'}
            </p>
          </div>
        </div>

        {/* STATS BENTO */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-7">
          {[
            { label: 'Users', value: stats?.totalUsers ?? 0, color: 'bg-white', Icon: Users },
            { label: 'Co-Admins', value: stats?.coAdmins ?? 0, color: 'bg-[#00E5FF]', Icon: Shield },
            { label: 'Muted', value: stats?.mutedUsers ?? 0, color: 'bg-[#FF90E8]', Icon: VolumeX },
            { label: 'Open Reports', value: stats?.openReports ?? 0, color: 'bg-[#FFE600]', Icon: Flag },
            { label: 'Vault Posts', value: stats?.totalResources ?? 0, color: 'bg-[#A3E635]', Icon: FolderKanban },
            { label: 'Auto-Hidden', value: stats?.hiddenResources ?? 0, color: 'bg-red-200', Icon: ShieldAlert }
          ].map(({ label, value, color, Icon }) => (
            <div key={label} className={`p-4 ${color} rounded-2xl nb-card`}>
              <div className="flex items-center justify-between mb-1">
                <Icon className="w-4 h-4" strokeWidth={2.5} />
              </div>
              <div className="font-mono text-2xl font-extrabold tabular-nums">{value}</div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-black/70">{label}</div>
            </div>
          ))}
        </div>

        {/* TABS */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 mb-6 bg-white border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000] w-fit">
          <button
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-2 px-5 py-2 text-xs md:text-sm font-bold uppercase rounded-xl ${
              tab === 'users' ? 'bg-[#A3E635] border-2 border-black' : 'text-gray-600'
            }`}
          >
            <Users className="w-4 h-4" strokeWidth={2.5} />
            Users ({users.length})
          </button>
          <button
            onClick={() => setTab('reports')}
            className={`inline-flex items-center gap-2 px-5 py-2 text-xs md:text-sm font-bold uppercase rounded-xl ${
              tab === 'reports' ? 'bg-[#FFE600] border-2 border-black' : 'text-gray-600'
            }`}
          >
            <Flag className="w-4 h-4" strokeWidth={2.5} />
            Reports ({stats?.openReports ?? 0})
          </button>
          <button
            onClick={() => setTab('channels')}
            className={`inline-flex items-center gap-2 px-5 py-2 text-xs md:text-sm font-bold uppercase rounded-xl ${
              tab === 'channels' ? 'bg-[#00E5FF] border-2 border-black' : 'text-gray-600'
            }`}
          >
            <Hash className="w-4 h-4" strokeWidth={2.5} />
            Channels ({channels.filter((c) => c.status === 'pending').length} pending)
          </button>
        </div>

        {/* USERS TAB */}
        {tab === 'users' && (
          <div className="bg-white rounded-3xl nb-card overflow-hidden">
            <div className="p-4 border-b-[3px] border-black bg-[#F4F4F0] flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-grow sm:max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-500" strokeWidth={2.5} />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, username, email..."
                  className="w-full pl-10 pr-4 py-2 text-sm font-medium bg-white border-2 border-black rounded-xl outline-none"
                />
              </div>

              <div className="flex gap-1.5">
                {[
                  { label: 'All', value: '' },
                  { label: 'Co-Admins', value: 'coadmin' },
                  { label: 'Users', value: 'user' }
                ].map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => setRoleFilter(opt.value)}
                    className={`px-3.5 py-2 text-xs font-bold uppercase border-2 border-black rounded-xl ${
                      roleFilter === opt.value ? 'bg-black text-[#A3E635]' : 'bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-black bg-gray-50 font-mono text-[10px] uppercase tracking-wider text-gray-600">
                    <th className="p-4">User</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Campus</th>
                    <th className="p-4">Karma</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-gray-200">
                  {users.map((u) => {
                    const isTargetOwner = u.role === 'owner';
                    const canMute = !isTargetOwner && (isOwner || u.role !== 'coadmin');
                    return (
                      <tr key={u._id} className="hover:bg-[#F4F4F0]/60 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <AvatarBadge name={u.displayName || u.username} avatarUrl={u.avatarUrl} className="w-9 h-9 text-xs rounded-full" />
                            <div className="min-w-0">
                              <div className="text-sm font-bold truncate">{u.displayName || u.username}</div>
                              <div className="font-mono text-[11px] text-gray-500 truncate">@{u.username} • {u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase border-2 border-black rounded-full ${
                              u.role === 'owner'
                                ? 'bg-[#FFE600]'
                                : u.role === 'coadmin'
                                  ? 'bg-[#00E5FF]'
                                  : 'bg-gray-100'
                            }`}
                          >
                            {u.role === 'owner' && <Crown className="w-3 h-3" strokeWidth={2.5} />}
                            {u.role === 'coadmin' && <Shield className="w-3 h-3" strokeWidth={2.5} />}
                            {u.role === 'owner' ? 'Main Admin' : u.role === 'coadmin' ? 'Co-Admin' : 'User'}
                          </span>
                        </td>

                        <td className="p-4 text-xs font-bold text-gray-700 whitespace-nowrap">
                          {u.campusName || 'General'}
                        </td>

                        <td className="p-4 font-mono text-sm font-extrabold">
                          {u.karma}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          {u.isMuted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase bg-red-200 border-2 border-black rounded-full">
                              <VolumeX className="w-3 h-3" strokeWidth={2.5} />
                              Muted
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase bg-[#A3E635] border-2 border-black rounded-full">
                              Active
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {canMute && (
                              u.isMuted ? (
                                <button
                                  disabled={busyId === u._id}
                                  onClick={() => handleMute(u, 'unmute')}
                                  className="px-3 py-1.5 text-[11px] font-bold uppercase bg-[#A3E635] border-2 border-black rounded-xl"
                                >
                                  Unmute
                                </button>
                              ) : (
                                <select
                                  disabled={busyId === u._id}
                                  defaultValue=""
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleMute(u, e.target.value);
                                      e.target.value = '';
                                    }
                                  }}
                                  className="px-2.5 py-1.5 text-[11px] font-bold uppercase bg-[#FF90E8] border-2 border-black rounded-xl cursor-pointer outline-none"
                                >
                                  <option value="">Mute...</option>
                                  {MUTE_OPTIONS.map((m) => (
                                    <option key={m.value} value={m.value}>Mute {m.label}</option>
                                  ))}
                                </select>
                              )
                            )}

                            {isOwner && !isTargetOwner && (
                              <>
                                <button
                                  disabled={busyId === u._id}
                                  onClick={() => handleRoleChange(u, u.role === 'coadmin' ? 'user' : 'coadmin')}
                                  className={`px-3 py-1.5 text-[11px] font-bold uppercase border-2 border-black rounded-xl ${
                                    u.role === 'coadmin' ? 'bg-gray-200' : 'bg-[#00E5FF]'
                                  }`}
                                >
                                  {u.role === 'coadmin' ? 'Demote' : 'Make Co-Admin'}
                                </button>

                                <button
                                  disabled={busyId === u._id}
                                  onClick={() => handleDeleteUser(u)}
                                  title="Permanently remove user"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold uppercase text-white bg-red-600 border-2 border-black rounded-xl"
                                >
                                  <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                                </button>
                              </>
                            )}

                            {isTargetOwner && (
                              <span className="font-mono text-[10px] font-bold uppercase text-gray-400">
                                Protected
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === 'reports' && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              {['open', 'all'].map((s) => (
                <button
                  key={s}
                  onClick={() => setReportFilter(s)}
                  className={`px-4 py-1.5 text-xs font-bold uppercase border-2 border-black rounded-xl ${
                    reportFilter === s ? 'bg-black text-[#FFE600]' : 'bg-white'
                  }`}
                >
                  {s === 'open' ? 'Open Queue' : 'All History'}
                </button>
              ))}
            </div>

            {reports.length === 0 ? (
              <div className="p-10 text-center bg-white rounded-3xl nb-card">
                <div className="w-14 h-14 mx-auto mb-3 bg-[#A3E635] border-[3px] border-black rounded-2xl flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" strokeWidth={2.5} />
                </div>
                <h3 className="text-xl font-bold">Queue is spotless.</h3>
                <p className="text-sm font-medium text-gray-600 mt-1">
                  No flagged public content waiting for review.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {reports.map((report) => (
                  <div key={report._id} className="p-5 bg-white rounded-3xl nb-card flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#FFE600] border-2 border-black rounded-full">
                          {report.targetType === 'resource'
                            ? 'Vault Post'
                            : report.targetType === 'pulse'
                              ? 'Campus Pulse'
                              : `Channel: ${report.roomName || 'Public'}`}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase border-2 border-black rounded-full ${
                            report.status === 'open' ? 'bg-red-200' : 'bg-gray-100'
                          }`}
                        >
                          {report.status}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-red-700 mb-1">
                        Reason: {report.reason}
                      </div>
                      <p className="p-3 text-sm font-medium bg-[#F4F4F0] border-2 border-black rounded-xl mb-2">
                        {report.targetPreview || 'No preview available'}
                      </p>
                      {report.details && (
                        <p className="text-xs italic text-gray-600 mb-2">
                          Reporter note: &ldquo;{report.details}&rdquo;
                        </p>
                      )}
                      <div className="font-mono text-[11px] text-gray-500">
                        Author: <span className="font-bold text-black">@{report.targetAuthorUsername}</span> • Reported by @{report.reporterUsername}
                      </div>
                    </div>

                    {report.status === 'open' && (
                      <div className="flex gap-2">
                        <button
                          disabled={busyId === report._id}
                          onClick={() => handleReportAction(report, 'restore')}
                          className="flex-1 py-2.5 text-xs font-bold uppercase bg-[#A3E635] rounded-xl nb-btn"
                        >
                          Restore
                        </button>
                        <button
                          disabled={busyId === report._id}
                          onClick={() => handleReportAction(report, 'remove')}
                          className="flex-1 py-2.5 text-xs font-bold uppercase text-white bg-red-600 rounded-xl nb-btn"
                        >
                          Remove & -15 Karma
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CHANNELS TAB */}
        {tab === 'channels' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {channels.map((ch) => (
              <div key={ch._id} className="p-5 bg-white rounded-3xl nb-card flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase border-2 border-black rounded-full ${
                        ch.status === 'pending'
                          ? 'bg-[#FFE600]'
                          : ch.status === 'approved'
                            ? 'bg-[#A3E635]'
                            : 'bg-red-200'
                      }`}
                    >
                      {ch.status}
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-gray-100 border-2 border-black rounded-full">
                      {ch.department ? `${ch.department} Only` : 'Open to All'}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold mb-1">#{ch.name}</h3>
                  <p className="text-sm font-medium text-gray-600 mb-2">
                    {ch.description || 'No description'}
                  </p>
                  <div className="font-mono text-[11px] text-gray-500">
                    Requested by <span className="font-bold text-black">@{ch.requestedBy}</span>
                    {ch.isDefault && ' • Default'}
                  </div>
                </div>

                <div className="flex gap-2">
                  {ch.status === 'pending' && (
                    <>
                      <button
                        disabled={busyId === ch._id}
                        onClick={() => handleChannelDecision(ch, 'approve')}
                        className="flex-1 py-2.5 text-xs font-bold uppercase bg-[#A3E635] rounded-xl nb-btn"
                      >
                        Approve
                      </button>
                      <button
                        disabled={busyId === ch._id}
                        onClick={() => handleChannelDecision(ch, 'reject')}
                        className="flex-1 py-2.5 text-xs font-bold uppercase bg-red-300 rounded-xl nb-btn"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {!ch.isDefault && ch.status !== 'pending' && (
                    <button
                      disabled={busyId === ch._id}
                      onClick={() => handleDeleteChannel(ch)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold uppercase text-white bg-red-600 rounded-xl nb-btn"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
