import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import ConfirmModal from '../components/ConfirmModal';
import LeetCodeCard from '../components/LeetCodeCard';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';

export default function Profile() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState('');
  const [campusName, setCampusName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [karma, setKarma] = useState(10);
  const [friends, setFriends] = useState([]);
  const [leetcodeStats, setLeetcodeStats] = useState(null);
  const [syncingLeetcode, setSyncingLeetcode] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const [formData, setFormData] = useState({
    username: '',
    displayName: '',
    degree: '',
    graduationYear: '',
    techStack: '',
    studyGoals: '',
    bio: '',
    githubLink: '',
    leetcodeUsername: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await apiFetch('/api/users/profile');
        if (response.ok) {
          const data = await response.json();
          setFormData({
            username: data.username || '',
            displayName: data.displayName || '',
            degree: data.degree || '',
            graduationYear: data.graduationYear || '',
            techStack: data.techStack ? data.techStack.join(', ') : '',
            studyGoals: data.studyGoals ? data.studyGoals.join(', ') : '',
            bio: data.bio || '',
            githubLink: data.githubLink || '',
            leetcodeUsername: data.leetcodeUsername || ''
          });
          setEmail(data.email || 'No email attached');
          setCampusName(data.campusName || '');
          setAvatarUrl(data.avatarUrl || '');
          setKarma(data.karma ?? 10);
          setFriends(data.friends || []);
          setLeetcodeStats(data.leetcodeStats || null);
        } else {
          showToast('Failed to load profile.', 'error');
        }
      } catch {
        showToast('Could not connect to server.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [showToast]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const techArray = formData.techStack.split(',').map((i) => i.trim()).filter(Boolean);
    const goalsArray = formData.studyGoals.split(',').map((i) => i.trim()).filter(Boolean);

    try {
      const response = await apiFetch('/api/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          ...formData,
          graduationYear: formData.graduationYear === '' ? null : Number(formData.graduationYear),
          techStack: techArray,
          studyGoals: goalsArray
        })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setFormData((f) => ({ ...f, leetcodeUsername: data.leetcodeUsername || f.leetcodeUsername }));
        showToast('Student ID updated.', 'success');
      } else {
        showToast(data.message || 'Failed to update profile.', 'error');
      }
    } catch {
      showToast('Server error while saving stats.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncLeetCode = async () => {
    if (!formData.leetcodeUsername.trim()) {
      showToast('Enter your LeetCode username or profile URL first.', 'info');
      return;
    }
    setSyncingLeetcode(true);
    try {
      const res = await apiFetch('/api/users/leetcode/sync', {
        method: 'POST',
        body: JSON.stringify({ leetcodeUsername: formData.leetcodeUsername })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFormData((f) => ({ ...f, leetcodeUsername: data.leetcodeUsername }));
        setLeetcodeStats(data.leetcodeStats);
        showToast(data.message || 'LeetCode stats synced.', 'success');
      } else {
        showToast(data.message || 'Could not sync LeetCode.', 'error');
      }
    } catch {
      showToast('Server error syncing LeetCode.', 'error');
    } finally {
      setSyncingLeetcode(false);
    }
  };

  const confirmRemoveFriend = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      const response = await apiFetch('/api/users/remove-friend', {
        method: 'POST',
        body: JSON.stringify({ targetUsername: removeTarget })
      });

      if (response.ok) {
        setFriends((prev) => prev.filter((f) => f !== removeTarget));
        showToast(`Removed @${removeTarget}.`, 'info');
        setRemoveTarget(null);
      } else {
        showToast('Failed to remove friend.', 'error');
      }
    } catch {
      showToast('Server error while removing friend.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen font-mono text-lg font-bold bg-canvas">
        Minting Student ID...
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex-grow w-full max-w-6xl px-4 py-6 mx-auto md:px-8 md:py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <span className="inline-block px-3 py-1 mb-3 font-mono text-[10px] font-bold uppercase tracking-widest bg-[#FFE600] border-2 border-black rounded-full">
            Campus Pass
          </span>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Your Student ID.</h1>
          <p className="mt-1.5 text-base md:text-lg font-medium text-gray-600">
            This card shows up in Buddy Radar, Comms & live Focus rooms.
          </p>
        </motion.div>

        <div className="flex flex-col gap-8 lg:flex-row">
          {/* LEFT: Collectible Student ID Card */}
          <div className="w-full lg:w-[36%]">
            <div className="sticky top-24 bg-dark-grid text-white border-[4px] border-black rounded-[32px] shadow-[9px_9px_0_0_#A3E635] overflow-hidden">
              {/* Top ID Banner */}
              <div className="px-6 py-3 bg-[#A3E635] text-black border-b-[3px] border-black flex items-center justify-between">
                <span className="font-mono text-xs font-extrabold uppercase tracking-widest">
                  The Index • Pass
                </span>
                <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 bg-black text-[#A3E635] rounded-full">
                  ACTIVE
                </span>
              </div>

              <div className="p-6 flex flex-col items-center text-center">
                <div className="mb-4">
                  <AvatarBadge
                    name={formData.displayName || formData.username}
                    avatarUrl={avatarUrl}
                    className="w-24 h-24 text-4xl rounded-2xl"
                    borderClass="border-[4px] border-[#A3E635]"
                  />
                </div>

                <h2 className="text-2xl font-bold tracking-tight">
                  {formData.displayName || formData.username || 'Student'}
                </h2>
                <p className="font-mono text-sm text-gray-400">@{formData.username || 'username'}</p>

                {campusName && (
                  <span className="inline-flex items-center gap-1 mt-3 px-3 py-1 text-xs font-bold bg-[#FFE600] text-black rounded-full">
                    <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
                    {campusName}
                  </span>
                )}

                <div className="grid grid-cols-2 gap-3 w-full mt-5">
                  <div className="p-3 bg-white/10 border border-white/20 rounded-2xl">
                    <div className="font-mono text-xl font-extrabold text-[#FFE600]">{karma}</div>
                    <div className="font-mono text-[10px] text-gray-400 uppercase">Karma</div>
                  </div>
                  <div className="p-3 bg-white/10 border border-white/20 rounded-2xl">
                    <div className="font-mono text-xl font-extrabold text-[#00E5FF]">{friends.length}</div>
                    <div className="font-mono text-[10px] text-gray-400 uppercase">Squad</div>
                  </div>
                </div>

                <div className="w-full px-4 py-2.5 mt-4 text-xs font-bold uppercase bg-white text-black border-2 border-black rounded-xl">
                  {formData.degree || 'Degree Unknown'} • Class of {formData.graduationYear || '??'}
                </div>

                {formData.bio && (
                  <p className="mt-4 text-sm italic text-gray-300">&ldquo;{formData.bio}&rdquo;</p>
                )}

                <div className="flex flex-wrap justify-center gap-1.5 mt-5">
                  {(formData.techStack ? formData.techStack.split(',') : []).slice(0, 4).map((tech, idx) => (
                    tech.trim() && (
                      <span key={idx} className="px-2.5 py-0.5 text-[11px] font-bold bg-[#00E5FF] text-black rounded-full">
                        {tech.trim()}
                      </span>
                    )
                  ))}
                </div>

                {/* Decorative barcode strip */}
                <div className="w-full mt-6 pt-4 border-t border-white/15 flex items-end justify-center gap-[3px] opacity-60 h-10">
                  {[3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 2, 1, 3].map((w, i) => (
                    <div
                      key={i}
                      style={{ width: `${w * 2}px`, height: `${i % 3 === 0 ? 22 : 16}px` }}
                      className="bg-white"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Edit Form & Squad Manager */}
          <div className="w-full lg:w-[64%] flex flex-col gap-7">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6 p-6 md:p-8 bg-white rounded-3xl nb-card">
              <div className="p-5 bg-[#FF90E8]/30 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-lg font-bold">Identity</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Email Address</label>
                    <input
                      type="text"
                      value={email}
                      readOnly
                      disabled
                      className="px-4 py-3 font-medium bg-gray-200 border-2 border-gray-400 text-gray-600 rounded-xl cursor-not-allowed"
                    />
                  </div>
                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Display Name</label>
                    <input
                      type="text"
                      name="displayName"
                      value={formData.displayName}
                      onChange={handleChange}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="Your real name or alias"
                    />
                  </div>
                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Bio</label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      rows="2"
                      maxLength={240}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="Locking in for finals..."
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#00E5FF]/25 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-lg font-bold">Academics</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Degree / Program</label>
                    <input
                      type="text"
                      name="degree"
                      value={formData.degree}
                      onChange={handleChange}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="e.g., B.E. Computer Science"
                    />
                  </div>
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Graduation Year</label>
                    <input
                      type="number"
                      name="graduationYear"
                      min={1990}
                      max={2040}
                      value={formData.graduationYear}
                      onChange={handleChange}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="e.g., 2028"
                    />
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#FFE600]/35 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-lg font-bold">Tech & Goals</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Tech Stack (comma separated)</label>
                    <input
                      type="text"
                      name="techStack"
                      value={formData.techStack}
                      onChange={handleChange}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="React, Django, Java, Python, C++"
                    />
                  </div>
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-xs font-bold uppercase tracking-wider">Study Goals (comma separated)</label>
                    <input
                      type="text"
                      name="studyGoals"
                      value={formData.studyGoals}
                      onChange={handleChange}
                      className="px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="DBMS, Operating Systems, DSA"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider">GitHub Link</label>
                    <input
                      type="url"
                      name="githubLink"
                      value={formData.githubLink}
                      onChange={handleChange}
                      className="w-full px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wider">LeetCode Username or URL (Optional)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        name="leetcodeUsername"
                        value={formData.leetcodeUsername}
                        onChange={handleChange}
                        className="flex-grow min-w-0 px-4 py-3 font-medium bg-white border-2 border-black outline-none rounded-xl focus:shadow-[3px_3px_0_0_#A3E635]"
                        placeholder="e.g., your_handle or leetcode.com/u/..."
                      />
                      <button
                        type="button"
                        disabled={syncingLeetcode}
                        onClick={handleSyncLeetCode}
                        className="flex-shrink-0 px-4 py-3 text-xs font-bold uppercase bg-[#FFE600] rounded-xl nb-btn disabled:opacity-60"
                      >
                        {syncingLeetcode ? 'Syncing...' : 'Sync'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-4 text-lg font-bold uppercase text-white bg-black rounded-2xl nb-btn-lime disabled:opacity-60"
              >
                {saving ? 'Saving ID...' : 'Save Student ID →'}
              </button>
            </form>

            {(formData.leetcodeUsername || leetcodeStats?.totalSolved > 0) && (
              <LeetCodeCard
                leetcodeUsername={formData.leetcodeUsername}
                stats={leetcodeStats}
                syncing={syncingLeetcode}
                onSync={handleSyncLeetCode}
              />
            )}

            <div className="p-6 bg-white rounded-3xl nb-card">
              <h3 className="mb-4 text-lg font-bold">Manage Squad ({friends.length})</h3>
              <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-1">
                {friends.length === 0 ? (
                  <p className="text-sm font-medium text-gray-500 p-3 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl">
                    No buddies yet — head to Buddy Finder to build your squad.
                  </p>
                ) : (
                  friends.map((friend) => (
                    <div key={friend} className="flex items-center justify-between p-3 bg-[#F4F4F0] border-2 border-black rounded-2xl">
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarBadge name={friend} className="w-9 h-9 text-xs rounded-full" />
                        <span className="font-bold truncate">@{friend}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(friend)}
                        className="flex-shrink-0 px-3.5 py-1.5 text-xs font-bold uppercase text-white bg-red-500 rounded-xl nb-btn"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <ConfirmModal
        open={Boolean(removeTarget)}
        title={`Remove @${removeTarget || ''}?`}
        description="They will be removed from your squad and your private DM thread will close."
        confirmLabel="Remove"
        loading={removing}
        onConfirm={confirmRemoveFriend}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
