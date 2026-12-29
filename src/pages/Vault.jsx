import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowBigUp,
  Bookmark,
  ExternalLink,
  FileText,
  Flag,
  FolderGit2,
  GitBranch,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import UserProfileModal from '../components/UserProfileModal';
import ReportModal from '../components/ReportModal';
import ConfirmModal from '../components/ConfirmModal';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';

const NOTE_CATEGORIES = ['Notes', 'PYQs', 'Cheat Sheet', 'Guide', 'Slides', 'Other'];
const SUBJECT_CHIPS = ['DBMS', 'OS', 'DSA', 'CN', 'Web Dev', 'Math'];

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'project', label: 'Projects' },
  { key: 'note', label: 'Notes' },
  { key: 'saved', label: 'Saved' }
];

function formatRelative(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export default function Vault() {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('all');
  const [sortBy, setSortBy] = useState('trending');
  const [campusOnly, setCampusOnly] = useState(false);
  const [hasCampus, setHasCampus] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSubject, setActiveSubject] = useState('');

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    type: 'project',
    title: '',
    description: '',
    link: '',
    repoLink: '',
    subject: '',
    noteCategory: 'Notes',
    tags: ''
  });
  const [pdfFile, setPdfFile] = useState(null);

  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [postingCommentId, setPostingCommentId] = useState(null);

  const [selectedProfile, setSelectedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchResources = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (activeTab === 'project' || activeTab === 'note') params.set('type', activeTab);
      if (activeTab === 'saved') params.set('savedOnly', 'true');
      if (sortBy) params.set('sort', sortBy);
      if (campusOnly) params.set('campus', 'mine');
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (activeSubject) params.set('subject', activeSubject);

      const res = await apiFetch(`/api/resources?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setHasCampus(Boolean(data.hasCampus));
      } else {
        showToast('Could not load Vault items.', 'error');
      }
    } catch {
      showToast('Server error loading Vault.', 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, sortBy, campusOnly, searchQuery, activeSubject, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResources();
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(timer);
  }, [fetchResources, searchQuery]);

  const openCreate = (presetType = 'project') => {
    setForm({
      type: presetType,
      title: '',
      description: '',
      link: '',
      repoLink: '',
      subject: activeSubject || '',
      noteCategory: 'Notes',
      tags: ''
    });
    setPdfFile(null);
    setShowCreateModal(true);
  };

  const handlePdfSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF files (.pdf) are allowed.', 'error');
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('PDF file must be 4 MB or smaller.', 'error');
      e.target.value = '';
      return;
    }
    setPdfFile(file);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (form.type === 'note' && !form.link.trim() && !pdfFile) {
      showToast('Add a resource link or upload a PDF file.', 'error');
      return;
    }
    setSubmitting(true);

    const tagsArray = form.tags.split(',').map((t) => t.trim()).filter(Boolean);

    try {
      let res;
      if (form.type === 'note' && pdfFile) {
        const fd = new FormData();
        fd.append('type', form.type);
        fd.append('title', form.title);
        fd.append('description', form.description);
        fd.append('link', form.link);
        fd.append('subject', form.subject);
        fd.append('noteCategory', form.noteCategory);
        fd.append('tags', JSON.stringify(tagsArray));
        fd.append('pdf', pdfFile);
        res = await apiFetch('/api/resources', { method: 'POST', body: fd });
      } else {
        res = await apiFetch('/api/resources', {
          method: 'POST',
          body: JSON.stringify({
            type: form.type,
            title: form.title,
            description: form.description,
            link: form.link,
            repoLink: form.repoLink,
            subject: form.subject,
            noteCategory: form.noteCategory,
            tags: tagsArray
          })
        });
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.item) {
        setItems((prev) => [data.item, ...prev]);
        setShowCreateModal(false);
        setPdfFile(null);
        showToast(`Published. +5 Karma (Total: ${data.newKarma})`, 'success');
      } else {
        showToast(data.message || 'Could not publish item.', 'error');
      }
    } catch {
      showToast('Server error while publishing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (item) => {
    if (item.isOwner) {
      showToast('You cannot upvote your own post.', 'info');
      return;
    }
    try {
      const res = await apiFetch(`/api/resources/${item._id}/upvote`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems((prev) =>
          prev.map((it) =>
            it._id === item._id
              ? { ...it, upvoteCount: data.upvoteCount, hasUpvoted: data.hasUpvoted }
              : it
          )
        );
      } else {
        showToast(data.message || 'Could not update upvote.', 'error');
      }
    } catch {
      showToast('Network error updating upvote.', 'error');
    }
  };

  const handleBookmark = async (item) => {
    try {
      const res = await apiFetch(`/api/resources/${item._id}/bookmark`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems((prev) => {
          const updated = prev.map((it) =>
            it._id === item._id ? { ...it, hasBookmarked: data.hasBookmarked } : it
          );
          return activeTab === 'saved' && !data.hasBookmarked
            ? updated.filter((it) => it._id !== item._id)
            : updated;
        });
        showToast(data.hasBookmarked ? 'Saved to your Vault.' : 'Removed from Saved.', 'info');
      }
    } catch {
      showToast('Network error updating bookmark.', 'error');
    }
  };

  const handleCommentSubmit = async (e, itemId) => {
    e.preventDefault();
    const text = (commentDrafts[itemId] || '').trim();
    if (!text || postingCommentId === itemId) return;
    setPostingCommentId(itemId);

    try {
      const res = await apiFetch(`/api/resources/${itemId}/comment`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems((prev) =>
          prev.map((it) =>
            it._id === itemId
              ? { ...it, comments: data.comments, commentCount: data.commentCount }
              : it
          )
        );
        setCommentDrafts((prev) => ({ ...prev, [itemId]: '' }));
      } else {
        showToast(data.message || 'Could not post comment.', 'error');
      }
    } catch {
      showToast('Network error posting comment.', 'error');
    } finally {
      setPostingCommentId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/resources/${deleteTarget._id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it._id !== deleteTarget._id));
        const suffix = typeof data.newKarma === 'number' ? ` (Total: ${data.newKarma})` : '';
        showToast(`Deleted. -5 Karma${suffix}`, 'info');
        setDeleteTarget(null);
      } else {
        showToast(data.message || 'Could not delete item.', 'error');
      }
    } catch {
      showToast('Network error deleting item.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleAuthorClick = async (username) => {
    setProfileLoading(true);
    setSelectedProfile({ username });
    try {
      const res = await apiFetch(`/api/users/public/${encodeURIComponent(username)}`);
      if (res.ok) {
        setSelectedProfile(await res.json());
      } else {
        setSelectedProfile(null);
      }
    } catch {
      setSelectedProfile(null);
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {/* HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div>
            <span className="inline-block px-3 py-1 mb-3 font-mono text-[10px] font-bold uppercase tracking-widest bg-[#FFE600] border-2 border-black rounded-full">
              Showcase & Study Vault
            </span>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Projects & Notes.</h1>
            <p className="mt-1.5 text-base md:text-lg font-medium text-gray-600">
              Ship what you built. Drop notes that save someone before midsems. Earn Karma on every upvote.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => openCreate('project')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Share Project</span>
            </button>
            <button
              onClick={() => openCreate('note')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold uppercase text-black bg-[#00E5FF] rounded-2xl nb-btn"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Drop Notes</span>
            </button>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="p-4 mb-6 bg-white rounded-3xl nb-card flex flex-col gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#F4F4F0] border-2 border-black rounded-2xl w-fit">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-1.5 text-xs md:text-sm font-bold rounded-xl transition-all ${
                    activeTab === tab.key
                      ? 'bg-[#A3E635] border-2 border-black shadow-[2px_2px_0_0_#000]'
                      : 'text-gray-600 hover:text-black'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search + Sort + Campus */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-grow sm:flex-grow-0">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-500" strokeWidth={2.5} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects, DBMS, tags..."
                  className="w-full sm:w-64 pl-10 pr-4 py-2 text-sm font-medium bg-[#F4F4F0] border-2 border-black rounded-xl outline-none focus:bg-white"
                />
              </div>

              <div className="flex gap-1 p-1 bg-[#F4F4F0] border-2 border-black rounded-xl">
                <button
                  onClick={() => setSortBy('trending')}
                  className={`px-3 py-1 text-xs font-bold uppercase rounded-lg ${
                    sortBy === 'trending' ? 'bg-black text-[#A3E635]' : 'text-gray-600'
                  }`}
                >
                  Trending
                </button>
                <button
                  onClick={() => setSortBy('newest')}
                  className={`px-3 py-1 text-xs font-bold uppercase rounded-lg ${
                    sortBy === 'newest' ? 'bg-black text-[#A3E635]' : 'text-gray-600'
                  }`}
                >
                  Newest
                </button>
              </div>

              {hasCampus && (
                <button
                  onClick={() => setCampusOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase border-2 border-black rounded-xl transition-all ${
                    campusOnly ? 'bg-[#FFE600]' : 'bg-white'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
                  My Campus
                </button>
              )}
            </div>
          </div>

          {/* Subject Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-gray-500 mr-1">
              Subject:
            </span>
            <button
              onClick={() => setActiveSubject('')}
              className={`px-3 py-1 text-xs font-bold rounded-full border-2 border-black ${
                activeSubject === '' ? 'bg-black text-white' : 'bg-white'
              }`}
            >
              All
            </button>
            {SUBJECT_CHIPS.map((sub) => (
              <button
                key={sub}
                onClick={() => setActiveSubject((cur) => (cur === sub ? '' : sub))}
                className={`px-3 py-1 text-xs font-bold rounded-full border-2 border-black ${
                  activeSubject === sub ? 'bg-[#00E5FF]' : 'bg-white hover:bg-gray-100'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* FEED GRID */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 bg-white/70 border-[3px] border-black rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl nb-card">
            <div className="w-16 h-16 mx-auto mb-4 bg-[#F4F4F0] border-[3px] border-black rounded-2xl flex items-center justify-center">
              {activeTab === 'note' ? <FileText className="w-8 h-8" strokeWidth={2.5} /> : <FolderGit2 className="w-8 h-8" strokeWidth={2.5} />}
            </div>
            <h2 className="text-2xl font-bold">Nothing here yet.</h2>
            <p className="mt-2 font-medium text-gray-600 max-w-md mx-auto">
              {activeTab === 'saved'
                ? 'Bookmark projects or notes you want to come back to before exams.'
                : 'Be the first to drop a project or useful study note and earn +5 Karma.'}
            </p>
            {activeTab !== 'saved' && (
              <button
                onClick={() => openCreate(activeTab === 'note' ? 'note' : 'project')}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-bold uppercase bg-[#A3E635] rounded-2xl nb-btn"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>{activeTab === 'note' ? 'Drop First Note' : 'Share First Project'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {items.map((item) => {
              const isProject = item.type === 'project';
              const commentsOpen = openCommentsId === item._id;

              return (
                <motion.article
                  key={item._id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col bg-white rounded-3xl nb-card overflow-hidden"
                >
                  {/* Card Top Banner */}
                  <div
                    className={`px-5 py-2.5 border-b-[3px] border-black flex items-center justify-between gap-2 ${
                      isProject ? 'bg-[#A3E635]' : 'bg-[#00E5FF]'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-wider">
                      {isProject ? (
                        <FolderGit2 className="w-3.5 h-3.5" strokeWidth={2.5} />
                      ) : (
                        <FileText className="w-3.5 h-3.5" strokeWidth={2.5} />
                      )}
                      <span>{isProject ? 'Project' : (item.noteCategory || 'Notes')}</span>
                      {item.subject && <span className="opacity-70">/ {item.subject}</span>}
                    </div>

                    <div className="flex items-center gap-2">
                      {item.campusName && (
                        <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-white border-2 border-black rounded-full">
                          <MapPin className="w-2.5 h-2.5" strokeWidth={2.5} />
                          {item.campusName}
                        </span>
                      )}
                      <span className="font-mono text-[10px] font-bold opacity-75">
                        {formatRelative(item.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex flex-col flex-grow">
                    {/* Author Row */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <button
                        onClick={() => handleAuthorClick(item.authorUsername)}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <AvatarBadge
                          name={item.authorDisplayName || item.authorUsername}
                          avatarUrl={item.authorAvatarUrl}
                          className="w-8 h-8 text-xs rounded-full"
                        />
                        <div className="text-left min-w-0">
                          <div className="text-xs font-bold truncate group-hover:underline">
                            {item.authorDisplayName || item.authorUsername}
                          </div>
                          <div className="font-mono text-[10px] text-gray-500 truncate">
                            @{item.authorUsername}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1">
                        {item.trustedDomain && (
                          <span
                            title={`Verified host: ${item.trustedDomain}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-bold bg-[#A3E635]/40 border-2 border-black rounded-full"
                          >
                            <ShieldCheck className="w-3 h-3" strokeWidth={2.5} />
                            {item.trustedDomain}
                          </span>
                        )}
                        {item.isOwner ? (
                          <button
                            onClick={() => setDeleteTarget(item)}
                            title="Delete post"
                            className="p-2 text-gray-500 hover:text-red-600 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={2.2} />
                          </button>
                        ) : (
                          <button
                            onClick={() => setReportTarget({
                              targetType: 'resource',
                              targetId: item._id,
                              preview: item.title
                            })}
                            title="Report fake or misleading content"
                            className="p-2 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                          >
                            <Flag className="w-4 h-4" strokeWidth={2.2} />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-xl font-bold leading-snug mb-2">{item.title}</h3>
                    <p className="text-sm font-medium text-gray-700 leading-relaxed mb-4 flex-grow">
                      {item.description}
                    </p>

                    {/* Tags */}
                    {item.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {item.tags.map((tag, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#F4F4F0] border-2 border-black rounded-md"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action Links */}
                    {(item.link || item.repoLink || item.pdfFileId) && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {item.pdfFileId && (
                          <a
                            href={`${import.meta.env.VITE_API_URL}/api/resources/files/${item.pdfFileId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase text-black bg-[#FFE600] rounded-xl border-2 border-black shadow-[2px_2px_0_0_#000] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                          >
                            <FileText className="w-3.5 h-3.5" strokeWidth={2.5} />
                            <span>Open PDF{item.pdfSize ? ` (${(item.pdfSize / (1024 * 1024)).toFixed(1)} MB)` : ''}</span>
                          </a>
                        )}
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase text-white bg-black rounded-xl border-2 border-black shadow-[2px_2px_0_0_#A3E635] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                          >
                            <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.5} />
                            <span>{isProject ? 'Live Demo' : 'Open Link'}</span>
                          </a>
                        )}
                        {item.repoLink && (
                          <a
                            href={item.repoLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase text-black bg-white rounded-xl border-2 border-black shadow-[2px_2px_0_0_#000] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
                          >
                            <GitBranch className="w-3.5 h-3.5" strokeWidth={2.5} />
                            <span>Source Code</span>
                          </a>
                        )}
                      </div>
                    )}

                    {/* Footer Controls */}
                    <div className="pt-3 border-t-2 border-gray-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpvote(item)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-mono font-extrabold border-2 border-black rounded-xl transition-all ${
                            item.hasUpvoted
                              ? 'bg-[#FFE600] shadow-none translate-y-[1px]'
                              : 'bg-white shadow-[2px_2px_0_0_#000] hover:bg-gray-50'
                          }`}
                        >
                          <ArrowBigUp className={`w-4 h-4 ${item.hasUpvoted ? 'fill-black' : ''}`} strokeWidth={2.2} />
                          <span>{item.upvoteCount}</span>
                        </button>

                        <button
                          onClick={() => setOpenCommentsId(commentsOpen ? null : item._id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold border-2 border-black rounded-xl transition-all ${
                            commentsOpen ? 'bg-[#FF90E8]' : 'bg-white shadow-[2px_2px_0_0_#000] hover:bg-gray-50'
                          }`}
                        >
                          <MessageSquare className="w-3.5 h-3.5" strokeWidth={2.5} />
                          <span>{item.commentCount}</span>
                        </button>
                      </div>

                      <button
                        onClick={() => handleBookmark(item)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold border-2 border-black rounded-xl transition-all ${
                          item.hasBookmarked ? 'bg-black text-[#FFE600]' : 'bg-white shadow-[2px_2px_0_0_#000]'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${item.hasBookmarked ? 'fill-[#FFE600]' : ''}`} strokeWidth={2.5} />
                        <span className="hidden sm:inline">{item.hasBookmarked ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>

                    {/* Expandable Comments */}
                    <AnimatePresence>
                      {commentsOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-4 mt-3 border-t-2 border-dashed border-gray-300 flex flex-col gap-2.5">
                            {item.comments?.length > 0 ? (
                              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                                {item.comments.map((c) => (
                                  <div key={c._id} className="p-2.5 bg-[#F4F4F0] border-2 border-black rounded-xl text-xs">
                                    <span className="font-bold mr-1.5">@{c.username}</span>
                                    <span className="font-medium text-gray-800">{c.text}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs font-medium text-gray-400">No comments yet. Drop feedback or ask a question.</p>
                            )}

                            <form onSubmit={(e) => handleCommentSubmit(e, item._id)} className="flex gap-2">
                              <input
                                type="text"
                                maxLength={400}
                                value={commentDrafts[item._id] || ''}
                                onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [item._id]: e.target.value }))}
                                placeholder="Write a comment..."
                                className="flex-grow min-w-0 px-3 py-2 text-xs font-medium bg-[#F4F4F0] border-2 border-black rounded-xl outline-none focus:bg-white"
                              />
                              <button
                                type="submit"
                                disabled={postingCommentId === item._id || !(commentDrafts[item._id] || '').trim()}
                                className="inline-flex items-center justify-center px-3 py-2 bg-[#A3E635] border-2 border-black rounded-xl shadow-[2px_2px_0_0_#000] disabled:opacity-40"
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
      </main>

      {/* CREATE MODAL */}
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
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 md:p-7 bg-white border-4 border-black rounded-3xl shadow-[10px_10px_0_0_#000]"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-2xl font-bold">
                  {form.type === 'project' ? 'Share a Project' : 'Drop Useful Notes'}
                </h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 border-2 border-black rounded-xl hover:bg-gray-100"
                >
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>

              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 mb-5 bg-[#F4F4F0] border-2 border-black rounded-2xl">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: 'project' }))}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold uppercase rounded-xl ${
                    form.type === 'project' ? 'bg-[#A3E635] border-2 border-black shadow-[2px_2px_0_0_#000]' : 'text-gray-600'
                  }`}
                >
                  <FolderGit2 className="w-4 h-4" strokeWidth={2.5} />
                  Project
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, type: 'note' }))}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold uppercase rounded-xl ${
                    form.type === 'note' ? 'bg-[#00E5FF] border-2 border-black shadow-[2px_2px_0_0_#000]' : 'text-gray-600'
                  }`}
                >
                  <FileText className="w-4 h-4" strokeWidth={2.5} />
                  Notes / Resource
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="flex flex-col gap-3.5">
                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Title</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder={form.type === 'project' ? 'e.g., Campus Lost & Found App' : 'e.g., DBMS Normalization Complete Notes'}
                    className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Description</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={800}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder={form.type === 'project' ? 'What does it do? What stack did you use? Any feedback wanted?' : 'What topics/units are covered? Why is this helpful?'}
                    className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">
                      Subject (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={form.subject}
                      onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                      placeholder="e.g., DBMS, OS, DSA"
                      className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                    />
                  </div>

                  {form.type === 'note' && (
                    <div>
                      <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Category</label>
                      <select
                        value={form.noteCategory}
                        onChange={(e) => setForm((f) => ({ ...f, noteCategory: e.target.value }))}
                        className="w-full px-4 py-2.5 text-sm font-bold bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                      >
                        {NOTE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {form.type === 'note' && (
                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">
                      Upload PDF File (Max 4 MB)
                    </label>
                    {pdfFile ? (
                      <div className="flex items-center justify-between gap-2 p-3 bg-[#FFE600]/40 border-2 border-black rounded-xl">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 flex-shrink-0" strokeWidth={2.5} />
                          <span className="text-xs font-bold truncate">{pdfFile.name}</span>
                          <span className="font-mono text-[10px] text-gray-600 flex-shrink-0">
                            {(pdfFile.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPdfFile(null)}
                          className="p-1 border-2 border-black rounded-lg bg-white hover:bg-red-100"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 w-full p-4 bg-[#F4F4F0] border-2 border-dashed border-black rounded-xl cursor-pointer hover:bg-[#FFE600]/30 transition-colors">
                        <Upload className="w-4 h-4" strokeWidth={2.5} />
                        <span className="text-xs font-bold uppercase">Choose PDF Document</span>
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={handlePdfSelect}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                )}

                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">
                    {form.type === 'project'
                      ? 'Live Demo URL (Optional)'
                      : `Resource Link (${pdfFile ? 'Optional since PDF attached' : 'or upload PDF above'})`}
                  </label>
                  <input
                    type="url"
                    required={form.type === 'note' && !pdfFile}
                    value={form.link}
                    onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                  />
                </div>

                {form.type === 'project' && (
                  <div>
                    <label className="block mb-1 text-xs font-bold uppercase tracking-wider">GitHub / Repo URL (Optional)</label>
                    <input
                      type="url"
                      value={form.repoLink}
                      onChange={(e) => setForm((f) => ({ ...f, repoLink: e.target.value }))}
                      placeholder="https://github.com/..."
                      className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block mb-1 text-xs font-bold uppercase tracking-wider">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={form.tags}
                    onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                    placeholder={form.type === 'project' ? 'React, Node, MongoDB' : 'Unit 3, Handwritten, Midsem'}
                    className="w-full px-4 py-2.5 text-sm font-medium bg-gray-100 border-2 border-black rounded-xl outline-none focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 mt-2 text-base font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish (+5 Karma)'}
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
            setItems((prev) => prev.filter((it) => it._id !== reportTarget.targetId));
          }
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === 'note' ? 'Delete this note?' : 'Delete this project?'}
        description={
          deleteTarget
            ? `"${deleteTarget.title}"${deleteTarget.pdfFileId ? ' and its uploaded PDF' : ''} will be permanently removed from the Vault.`
            : ''
        }
        badge="-5 Karma penalty"
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
