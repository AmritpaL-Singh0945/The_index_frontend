import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Award,
  BarChart2,
  Flag,
  Flame,
  HelpCircle,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  ThumbsUp,
  Timer,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import UserProfileModal from '../components/UserProfileModal';
import ReportModal from '../components/ReportModal';
import ConfirmModal from '../components/ConfirmModal';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../utils/auth';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'session', label: 'Wins' },
  { key: 'doubt', label: 'Doubts' },
  { key: 'poll', label: 'Polls' },
  { key: 'milestone', label: 'Milestones' }
];

const SUBJECT_PRESETS = ['DBMS', 'OS', 'DSA', 'CN', 'Web Dev', 'Math'];

function formatRelative(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function formatFocusDuration(minutes = 0) {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function Pulse() {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [campusOnly, setCampusOnly] = useState(false);
  const [hasCampus, setHasCampus] = useState(false);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newActivityAvailable, setNewActivityAvailable] = useState(false);

  const [leaderboard, setLeaderboard] = useState([]);
  const [boardMode, setBoardMode] = useState('focus'); // 'focus' | 'leetcode'
  const [myStats, setMyStats] = useState(null);
  const [weekKey, setWeekKey] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: 'doubt',
    text: '',
    subject: '',
    options: ['', '']
  });

  const [openRepliesId, setOpenRepliesId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [postingReplyId, setPostingReplyId] = useState(null);

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFeed = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (activeTab !== 'all') params.set('type', activeTab);
      if (sortBy) params.set('sort', sortBy);
      if (campusOnly) params.set('campus', 'mine');

      const res = await apiFetch(`/api/pulse?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
        setHasCampus(Boolean(data.hasCampus));
        setNewActivityAvailable(false);
      }
    } catch {
      showToast('Could not load Campus Pulse.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, sortBy, campusOnly, showToast]);

  const loadLeaderboard = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('mode', boardMode);
      if (campusOnly) params.set('campus', 'mine');
      const res = await apiFetch(`/api/pulse/leaderboard?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data.leaderboard || []);
        setMyStats(data.me || null);
        setWeekKey(data.weekKey || '');
      }
    } catch {
      // non-fatal
    }
  }, [campusOnly, boardMode]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const params = new URLSearchParams();
        if (activeTab !== 'all') params.set('type', activeTab);
        if (sortBy) params.set('sort', sortBy);
        if (campusOnly) params.set('campus', 'mine');

        const lbParams = new URLSearchParams();
        lbParams.set('mode', boardMode);
        if (campusOnly) lbParams.set('campus', 'mine');

        const [feedRes, lbRes] = await Promise.all([
          apiFetch(`/api/pulse?${params.toString()}`),
          apiFetch(`/api/pulse/leaderboard?${lbParams.toString()}`)
        ]);
        if (!active) return;

        if (feedRes.ok) {
          const feedData = await feedRes.json();
          setPosts(feedData.posts || []);
          setHasCampus(Boolean(feedData.hasCampus));
          setNewActivityAvailable(false);
        }
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          setLeaderboard(lbData.leaderboard || []);
          setMyStats(lbData.me || null);
          setWeekKey(lbData.weekKey || '');
        }
      } catch {
        if (active) showToast('Could not load Campus Pulse.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [activeTab, sortBy, campusOnly, boardMode, showToast]);

  // Real-time feed update banner when someone posts a win/doubt/poll
  useEffect(() => {
    if (!socket) return undefined;
    const onPulseUpdated = () => {
      setNewActivityAvailable(true);
      loadLeaderboard();
    };
    socket.on('pulse_updated', onPulseUpdated);
    return () => socket.off('pulse_updated', onPulseUpdated);
  }, [socket, loadLeaderboard]);

  const openCreate = (type) => {
    setForm({ type, text: '', subject: '', options: ['', ''] });
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      const res = await apiFetch('/api/pulse', {
        method: 'POST',
        body: JSON.stringify({
          type: form.type,
          text: form.text,
          subject: form.subject,
          options: form.type === 'poll' ? form.options : undefined
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.post) {
        setPosts((prev) => [data.post, ...prev]);
        setShowCreateModal(false);
        showToast(`Posted to Pulse. +3 Karma (Total: ${data.newKarma})`, 'success');
        loadLeaderboard();
      } else {
        showToast(data.message || 'Could not publish post.', 'error');
      }
    } catch {
      showToast('Server error publishing post.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespect = async (post) => {
    if (post.isAuthor) {
      showToast('You cannot respect your own post.', 'info');
      return;
    }
    try {
      const res = await apiFetch(`/api/pulse/${post._id}/respect`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === post._id
              ? { ...p, respectCount: data.respectCount, hasRespected: data.hasRespected }
              : p
          )
        );
      } else {
        showToast(data.message || 'Could not update respect.', 'error');
      }
    } catch {
      showToast('Network error updating respect.', 'error');
    }
  };

  const handleVote = async (postId, optionId) => {
    try {
      const res = await apiFetch(`/api/pulse/${postId}/vote`, {
        method: 'POST',
        body: JSON.stringify({ optionId })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === postId
              ? { ...p, pollOptions: data.pollOptions, totalVotes: data.totalVotes }
              : p
          )
        );
      } else {
        showToast(data.message || 'Could not record vote.', 'error');
      }
    } catch {
      showToast('Network error voting.', 'error');
    }
  };

  const handleReplySubmit = async (e, postId) => {
    e.preventDefault();
    const text = (replyDrafts[postId] || '').trim();
    if (!text || postingReplyId === postId) return;
    setPostingReplyId(postId);

    try {
      const res = await apiFetch(`/api/pulse/${postId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p._id === postId
              ? { ...p, replies: data.replies, replyCount: data.replyCount }
              : p
          )
        );
        setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
        if (data.awardedKarma) {
          showToast('Reply posted. +1 Karma for helping out.', 'success');
          loadLeaderboard();
        }
      } else {
        showToast(data.message || 'Could not post reply.', 'error');
      }
    } catch {
      showToast('Network error posting reply.', 'error');
    } finally {
      setPostingReplyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/pulse/${deleteTarget._id}`, { method: 'DELETE' });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
        showToast('Post deleted.', 'info');
        setDeleteTarget(null);
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.message || 'Could not delete post.', 'error');
      }
    } catch {
      showToast('Network error deleting post.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleProfileClick = async (username) => {
    setProfileLoading(true);
    setSelectedProfile({ username });
    try {
      const res = await apiFetch(`/api/users/public/${encodeURIComponent(username)}`);
      if (res.ok) setSelectedProfile(await res.json());
      else setSelectedProfile(null);
    } catch {
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  const addPollOption = () => {
    setForm((f) => (f.options.length < 4 ? { ...f, options: [...f.options, ''] } : f));
  };

  const updatePollOption = (idx, value) => {
    setForm((f) => ({
      ...f,
      options: f.options.map((opt, i) => (i === idx ? value : opt))
    }));
  };

  const removePollOption = (idx) => {
    setForm((f) => (f.options.length > 2 ? { ...f, options: f.options.filter((_, i) => i !== idx) } : f));
  };

  const renderCardHeader = (post) => {
    const map = {
      session: { label: 'Focus Win', bg: 'bg-[#A3E635]', Icon: Timer },
      doubt: { label: 'Doubt Drop', bg: 'bg-[#00E5FF]', Icon: HelpCircle },
      poll: { label: 'Campus Poll', bg: 'bg-[#FF90E8]', Icon: BarChart2 },
      milestone: { label: 'Milestone', bg: 'bg-[#FFE600]', Icon: Award }
    };
    const meta = map[post.type] || map.session;
    const Icon = meta.Icon;

    return (
      <div className={`px-5 py-2.5 ${meta.bg} border-b-[3px] border-black flex items-center justify-between gap-2`}>
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-wider">
          <Icon className="w-3.5 h-3.5" strokeWidth={2.5} />
          <span>{meta.label}</span>
          {post.subject && <span className="opacity-70">/ {post.subject}</span>}
        </div>
        <div className="flex items-center gap-2">
          {post.campusName && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-white border-2 border-black rounded-full">
              <MapPin className="w-2.5 h-2.5" strokeWidth={2.5} />
              {post.campusName}
            </span>
          )}
          <span className="font-mono text-[10px] font-bold opacity-75">
            {formatRelative(post.createdAt)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 font-mono text-[10px] font-bold uppercase tracking-widest bg-[#A3E635] border-2 border-black rounded-full">
              <Activity className="w-3 h-3" strokeWidth={2.5} />
              Live Activity Feed
            </span>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Campus Pulse.</h1>
            <p className="mt-1.5 text-base md:text-lg font-medium text-gray-600">
              Proof-of-work wins, quick polls, subject doubts, and weekly rankings.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => openCreate('doubt')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold uppercase text-black bg-[#00E5FF] rounded-2xl nb-btn"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Drop Doubt</span>
            </button>
            <button
              onClick={() => openCreate('poll')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>New Poll</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* LEFT 8 COLS: FEED STREAM */}
          <div className="flex flex-col gap-5 lg:col-span-8">
            {/* Filters */}
            <div className="p-3.5 bg-white rounded-3xl nb-card flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 p-1 bg-[#F4F4F0] border-2 border-black rounded-2xl">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all ${
                      activeTab === t.key
                        ? 'bg-[#A3E635] border-2 border-black shadow-[2px_2px_0_0_#000]'
                        : 'text-gray-600 hover:text-black'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex gap-1 p-1 bg-[#F4F4F0] border-2 border-black rounded-xl">
                  {['newest', 'top'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setSortBy(s)}
                      className={`px-3 py-1 text-xs font-bold uppercase rounded-lg ${
                        sortBy === s ? 'bg-black text-[#A3E635]' : 'text-gray-600'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {hasCampus && (
                  <button
                    onClick={() => setCampusOnly((v) => !v)}
                    className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-bold uppercase border-2 border-black rounded-xl ${
                      campusOnly ? 'bg-[#FFE600]' : 'bg-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
                    My Campus
                  </button>
                )}
              </div>
            </div>

            {/* Live New Activity Banner */}
            <AnimatePresence>
              {newActivityAvailable && (
                <motion.button
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  onClick={loadFeed}
                  className="w-full py-2.5 text-xs font-mono font-bold uppercase tracking-wider text-black bg-[#FFE600] border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000]"
                >
                  New campus activity — tap to refresh
                </motion.button>
              )}
            </AnimatePresence>

            {/* Posts */}
            {loading ? (
              <div className="flex flex-col gap-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-44 bg-white/70 border-[3px] border-black rounded-3xl animate-pulse" />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl nb-card">
                <div className="w-16 h-16 mx-auto mb-4 bg-[#F4F4F0] border-[3px] border-black rounded-2xl flex items-center justify-center">
                  <Activity className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-bold">Pulse is quiet right now.</h2>
                <p className="mt-2 text-sm font-medium text-gray-600 max-w-md mx-auto">
                  Finish a Pomodoro sprint to drop the first proof-of-work win, or start a poll / doubt.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  <button
                    onClick={() => navigate('/pomodoro')}
                    className="px-5 py-3 text-xs font-bold uppercase bg-[#A3E635] rounded-2xl nb-btn"
                  >
                    Start Focus Sprint
                  </button>
                  <button
                    onClick={() => openCreate('poll')}
                    className="px-5 py-3 text-xs font-bold uppercase bg-[#FF90E8] rounded-2xl nb-btn"
                  >
                    Launch a Poll
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {posts.map((post) => {
                  const repliesOpen = openRepliesId === post._id;
                  const userVotedAny = post.pollOptions?.some((o) => o.hasVoted);

                  return (
                    <motion.article
                      key={post._id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white rounded-3xl nb-card overflow-hidden"
                    >
                      {renderCardHeader(post)}

                      <div className="p-5">
                        {/* Author Row */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <button
                            onClick={() => handleProfileClick(post.authorUsername)}
                            className="flex items-center gap-2.5 min-w-0 group"
                          >
                            <AvatarBadge
                              name={post.authorDisplayName || post.authorUsername}
                              avatarUrl={post.authorAvatarUrl}
                              className="w-10 h-10 text-sm rounded-full"
                            />
                            <div className="text-left min-w-0">
                              <div className="text-sm font-bold truncate group-hover:underline">
                                {post.authorDisplayName || post.authorUsername}
                              </div>
                              <div className="font-mono text-[11px] text-gray-500 truncate">
                                @{post.authorUsername}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1">
                            {post.isOwner && (
                              <button
                                onClick={() => setDeleteTarget(post)}
                                title="Delete post"
                                className="p-2 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" strokeWidth={2.2} />
                              </button>
                            )}
                            {!post.isAuthor && (
                              <button
                                onClick={() => setReportTarget({
                                  targetType: 'pulse',
                                  targetId: post._id,
                                  preview: post.text
                                })}
                                title="Report post"
                                className="p-2 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                              >
                                <Flag className="w-4 h-4" strokeWidth={2.2} />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Text */}
                        <p className="text-base font-bold leading-relaxed mb-4">
                          {post.text}
                        </p>

                        {/* Session / Milestone Stats Pills */}
                        {(post.type === 'session' || post.type === 'milestone') && post.sessionMeta && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {post.sessionMeta.xpEarned > 0 && (
                              <span className="px-3 py-1 font-mono text-xs font-extrabold bg-[#FFE600] border-2 border-black rounded-full">
                                +{post.sessionMeta.xpEarned} Karma
                              </span>
                            )}
                            {post.sessionMeta.streakCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-3 py-1 font-mono text-xs font-extrabold bg-black text-[#A3E635] rounded-full">
                                <Flame className="w-3.5 h-3.5" strokeWidth={2.5} />
                                Day {post.sessionMeta.streakCount} Streak
                              </span>
                            )}
                            {post.sessionMeta.bonusLabel && (
                              <span className="px-3 py-1 font-mono text-xs font-bold bg-[#FF90E8] border-2 border-black rounded-full">
                                {post.sessionMeta.bonusLabel}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Interactive Poll Options */}
                        {post.type === 'poll' && (
                          <div className="flex flex-col gap-2 mb-4">
                            {post.pollOptions.map((opt) => {
                              const pct = post.totalVotes > 0
                                ? Math.round((opt.voteCount / post.totalVotes) * 100)
                                : 0;
                              return (
                                <button
                                  key={opt._id}
                                  onClick={() => handleVote(post._id, opt._id)}
                                  className={`relative w-full text-left px-4 py-2.5 border-2 border-black rounded-xl overflow-hidden transition-transform active:translate-y-0.5 ${
                                    opt.hasVoted ? 'bg-[#A3E635]/20' : 'bg-[#F4F4F0] hover:bg-gray-100'
                                  }`}
                                >
                                  {userVotedAny && (
                                    <div
                                      className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                                        opt.hasVoted ? 'bg-[#A3E635]' : 'bg-gray-200'
                                      }`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  )}
                                  <div className="relative z-10 flex items-center justify-between gap-2 text-sm font-bold">
                                    <span>{opt.text}</span>
                                    {userVotedAny && (
                                      <span className="font-mono text-xs font-extrabold">{pct}%</span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                            <div className="font-mono text-[10px] font-bold uppercase text-gray-500 px-1">
                              {post.totalVotes} {post.totalVotes === 1 ? 'vote' : 'votes'}
                            </div>
                          </div>
                        )}

                        {/* Footer Actions */}
                        <div className="pt-3 border-t-2 border-gray-200 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleRespect(post)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-extrabold border-2 border-black rounded-xl transition-all ${
                                post.hasRespected
                                  ? 'bg-[#FFE600] shadow-none translate-y-[1px]'
                                  : 'bg-white shadow-[2px_2px_0_0_#000] hover:bg-gray-50'
                              }`}
                            >
                              <ThumbsUp className={`w-3.5 h-3.5 ${post.hasRespected ? 'fill-black' : ''}`} strokeWidth={2.5} />
                              <span>Respect ({post.respectCount})</span>
                            </button>

                            <button
                              onClick={() => setOpenRepliesId(repliesOpen ? null : post._id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-bold border-2 border-black rounded-xl transition-all ${
                                repliesOpen ? 'bg-[#00E5FF]' : 'bg-white shadow-[2px_2px_0_0_#000] hover:bg-gray-50'
                              }`}
                            >
                              <MessageSquare className="w-3.5 h-3.5" strokeWidth={2.5} />
                              <span>{post.replyCount}</span>
                            </button>
                          </div>

                          {post.type === 'session' && (
                            <button
                              onClick={() => navigate(`/pomodoro?topic=${encodeURIComponent(post.subject || '')}`)}
                              className="px-3 py-1.5 text-[11px] font-bold uppercase text-white bg-black rounded-xl border-2 border-black shadow-[2px_2px_0_0_#A3E635]"
                            >
                              Match Sprint
                            </button>
                          )}
                        </div>

                        {/* Expandable Replies */}
                        <AnimatePresence>
                          {repliesOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-4 mt-3 border-t-2 border-dashed border-gray-300 flex flex-col gap-2.5">
                                {post.replies?.length > 0 ? (
                                  <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                                    {post.replies.map((r) => (
                                      <div key={r._id} className="p-2.5 bg-[#F4F4F0] border-2 border-black rounded-xl text-xs">
                                        <span className="font-bold mr-1.5">@{r.username}</span>
                                        <span className="font-medium text-gray-800">{r.text}</span>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs font-medium text-gray-400">
                                    {post.type === 'doubt' ? 'Answer first to earn +1 Karma.' : 'No replies yet.'}
                                  </p>
                                )}

                                <form onSubmit={(e) => handleReplySubmit(e, post._id)} className="flex gap-2">
                                  <input
                                    type="text"
                                    maxLength={400}
                                    value={replyDrafts[post._id] || ''}
                                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post._id]: e.target.value }))}
                                    placeholder={post.type === 'doubt' ? 'Drop your answer (+1 Karma)...' : 'Write a reply...'}
                                    className="flex-grow min-w-0 px-3 py-2 text-xs font-medium bg-[#F4F4F0] border-2 border-black rounded-xl outline-none focus:bg-white"
                                  />
                                  <button
                                    type="submit"
                                    disabled={postingReplyId === post._id || !(replyDrafts[post._id] || '').trim()}
                                    className="px-3 py-2 bg-[#A3E635] border-2 border-black rounded-xl shadow-[2px_2px_0_0_#000] disabled:opacity-40"
                                  >
                                    <Send className="w-3.5 h-3.5" strokeWidth={2.5} />
                                  </button>
                                </form>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT 4 COLS: STREAK CARD + WEEKLY LEADERBOARD */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            {/* Personal Streak Card */}
            <div className="p-6 bg-dark-grid text-white border-[4px] border-black rounded-3xl shadow-[7px_7px_0_0_#A3E635]">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#A3E635]">
                  Your Momentum
                </span>
                <span className="font-mono text-[11px] font-bold text-black bg-[#FFE600] px-2.5 py-0.5 rounded-full">
                  Rank #{myStats?.rank ?? '-'}
                </span>
              </div>

              <div className="flex items-center gap-3 mb-5">
                <div className="w-14 h-14 bg-[#A3E635] text-black border-[3px] border-black rounded-2xl flex items-center justify-center">
                  <Flame className="w-8 h-8 fill-black" strokeWidth={2} />
                </div>
                <div>
                  <div className="font-mono text-4xl font-extrabold leading-none tabular-nums">
                    {myStats?.streakCount ?? 0}d
                  </div>
                  <div className="text-xs font-medium text-gray-400 mt-1">
                    Best: {myStats?.longestStreak ?? 0}d streak
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="p-3 bg-white/10 border border-white/15 rounded-2xl">
                  <div className="font-mono text-lg font-extrabold text-[#FFE600]">
                    {formatFocusDuration(myStats?.weeklyFocusMinutes ?? 0)}
                  </div>
                  <div className="font-mono text-[10px] text-gray-400 uppercase">This Week</div>
                </div>
                <div className="p-3 bg-white/10 border border-white/15 rounded-2xl">
                  <div className="font-mono text-lg font-extrabold text-[#00E5FF]">
                    {formatFocusDuration(myStats?.totalFocusMinutes ?? 0)}
                  </div>
                  <div className="font-mono text-[10px] text-gray-400 uppercase">All Time</div>
                </div>
              </div>

              <button
                onClick={() => navigate('/pomodoro')}
                className="w-full py-3.5 text-sm font-bold uppercase text-black bg-[#A3E635] border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#fff] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
              >
                Start Sprint Now
              </button>
            </div>

            {/* Weekly Leaderboard */}
            <div className="p-5 bg-white rounded-3xl nb-card sticky top-24">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-2">
                  <Trophy className="w-5 h-5" strokeWidth={2.5} />
                  <h2 className="text-lg font-bold">Leaderboard</h2>
                </div>
                {weekKey && boardMode === 'focus' && (
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-[#F4F4F0] border-2 border-black rounded-full">
                    {weekKey}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 mb-4 bg-[#F4F4F0] border-2 border-black rounded-xl">
                <button
                  onClick={() => setBoardMode('focus')}
                  className={`py-1.5 text-[11px] font-bold uppercase rounded-lg ${
                    boardMode === 'focus' ? 'bg-[#A3E635] border-2 border-black' : 'text-gray-600'
                  }`}
                >
                  Focus
                </button>
                <button
                  onClick={() => setBoardMode('leetcode')}
                  className={`py-1.5 text-[11px] font-bold uppercase rounded-lg ${
                    boardMode === 'leetcode' ? 'bg-[#FFE600] border-2 border-black' : 'text-gray-600'
                  }`}
                >
                  LeetCode
                </button>
              </div>

              <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
                {leaderboard.length === 0 ? (
                  <p className="text-xs font-medium text-gray-500 p-3 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl">
                    {boardMode === 'leetcode'
                      ? 'Sync your LeetCode handle in Profile to join the coding board.'
                      : 'Complete a sprint to claim #1 on the board.'}
                  </p>
                ) : (
                  leaderboard.map((u) => {
                    const rankBg =
                      u.rank === 1
                        ? 'bg-[#FFE600]'
                        : u.rank === 2
                          ? 'bg-[#00E5FF]'
                          : u.rank === 3
                            ? 'bg-[#FF90E8]'
                            : 'bg-[#F4F4F0]';
                    return (
                      <button
                        key={u.username}
                        onClick={() => handleProfileClick(u.username)}
                        className={`flex items-center justify-between gap-2 p-2.5 border-2 border-black rounded-2xl text-left transition-transform hover:-translate-y-0.5 ${rankBg}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs font-extrabold w-6 text-center">
                            #{u.rank}
                          </span>
                          <AvatarBadge
                            name={u.displayName || u.username}
                            avatarUrl={u.avatarUrl}
                            className="w-8 h-8 text-xs rounded-full"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{u.displayName}</div>
                            <div className="font-mono text-[10px] text-black/60 truncate">
                              {boardMode === 'leetcode'
                                ? `${u.leetcodeUsername || u.username}`
                                : `${u.streakCount}d streak • ${u.karma} K`}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-extrabold flex-shrink-0">
                          {boardMode === 'leetcode'
                            ? `${u.leetcodeSolved} AC`
                            : formatFocusDuration(u.weeklyFocusMinutes)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create Doubt / Poll Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md p-6 bg-white border-4 border-black rounded-3xl shadow-[10px_10px_0_0_#000]"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">
                  {form.type === 'poll' ? 'Launch a Campus Poll' : 'Drop a Doubt'}
                </h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 border-2 border-black rounded-xl hover:bg-gray-100"
                >
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 mb-4 bg-[#F4F4F0] border-2 border-black rounded-2xl">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: 'doubt' }))}
                  className={`py-2 text-xs font-bold uppercase rounded-xl ${
                    form.type === 'doubt' ? 'bg-[#00E5FF] border-2 border-black' : 'text-gray-600'
                  }`}
                >
                  Doubt Drop
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: 'poll' }))}
                  className={`py-2 text-xs font-bold uppercase rounded-xl ${
                    form.type === 'poll' ? 'bg-[#FF90E8] border-2 border-black' : 'text-gray-600'
                  }`}
                >
                  Campus Poll
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="flex flex-col gap-3.5">
                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">
                    {form.type === 'poll' ? 'Poll Question' : 'Your Question'}
                  </label>
                  <textarea
                    required
                    rows={3}
                    maxLength={500}
                    value={form.text}
                    onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                    placeholder={form.type === 'poll' ? 'e.g., DBMS Unit 3 prepared for midsems?' : 'e.g., Can someone explain BCNF vs 3NF simply?'}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Subject (Optional)</label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {SUBJECT_PRESETS.map((sub) => (
                      <button
                        type="button"
                        key={sub}
                        onClick={() => setForm((f) => ({ ...f, subject: sub }))}
                        className={`px-2.5 py-1 text-[11px] font-bold border-2 border-black rounded-full ${
                          form.subject === sub ? 'bg-[#A3E635]' : 'bg-white'
                        }`}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                </div>

                {form.type === 'poll' && (
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider">Options (2-4)</label>
                    {form.options.map((opt, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={opt}
                          onChange={(e) => updatePollOption(idx, e.target.value)}
                          placeholder={`Option ${idx + 1}`}
                          className="flex-grow px-3.5 py-2 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                        />
                        {form.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removePollOption(idx)}
                            className="px-2.5 border-2 border-black rounded-xl hover:bg-red-100"
                          >
                            <X className="w-4 h-4" strokeWidth={2.5} />
                          </button>
                        )}
                      </div>
                    ))}
                    {form.options.length < 4 && (
                      <button
                        type="button"
                        onClick={addPollOption}
                        className="self-start text-xs font-bold uppercase underline"
                      >
                        + Add Option
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 mt-1 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish (+3 Karma)'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <UserProfileModal
        profile={selectedProfile}
        loading={profileLoading}
        onClose={() => setSelectedProfile(null)}
        onProfileChange={(updated) => setSelectedProfile(updated)}
      />

      <ReportModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(data) => {
          if (data?.autoHidden && reportTarget?.targetId) {
            setPosts((prev) => prev.filter((p) => p._id !== reportTarget.targetId));
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this Pulse post?"
        description="It will be permanently removed from MongoDB and the campus feed."
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
