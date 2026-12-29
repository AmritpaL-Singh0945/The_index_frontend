import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Star, Users } from 'lucide-react';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';
import AvatarBadge from './AvatarBadge';
import LeetCodeCard from './LeetCodeCard';

export default function UserProfileModal({ profile, loading, onClose, onProfileChange }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const handleAddFriend = async () => {
    if (!profile?.username || busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/users/friend-request', {
        method: 'POST',
        body: JSON.stringify({ targetUsername: profile.username })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(`Request sent to @${profile.username} (+2 Karma)`, 'success');
        onProfileChange?.({ ...profile, relationship: 'sent' });
      } else {
        showToast(data.message || 'Could not send request.', 'error');
      }
    } catch {
      showToast('Network error while sending request.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptFriend = async () => {
    if (!profile?.username || busy) return;
    setBusy(true);
    try {
      const res = await apiFetch('/api/users/accept-friend', {
        method: 'POST',
        body: JSON.stringify({ targetUsername: profile.username })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(`Connected with @${profile.username}.`, 'success');
        onProfileChange?.({
          ...profile,
          relationship: 'friend',
          friendsCount: (profile.friendsCount || 0) + 1
        });
      } else {
        showToast(data.message || 'Could not accept request.', 'error');
      }
    } catch {
      showToast('Network error while accepting request.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMessage = () => {
    if (!profile?.username) return;
    onClose();
    navigate(`/chat?dm=${encodeURIComponent(profile.username)}`);
  };

  return (
    <AnimatePresence>
      {profile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-7 bg-white border-4 border-black rounded-3xl shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] text-center relative"
          >
            {loading ? (
              <div className="py-10 font-mono text-base font-bold uppercase">Fetching Stats...</div>
            ) : (
              <>
                <div className="flex justify-center mb-4">
                  <AvatarBadge
                    name={profile.displayName || profile.username}
                    avatarUrl={profile.avatarUrl}
                    className="w-24 h-24 text-4xl rounded-full shadow-[4px_4px_0_0_#000]"
                    borderClass="border-4 border-black"
                  />
                </div>

                <h2 className="text-2xl font-bold uppercase">
                  {profile.displayName || profile.username}
                </h2>
                <p className="font-mono text-sm font-bold text-gray-500 mb-3">@{profile.username}</p>

                {profile.campusName && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 text-xs font-bold bg-[#FFE600] border-2 border-black rounded-full">
                    <MapPin className="w-3.5 h-3.5" strokeWidth={2.5} />
                    {profile.campusName}
                  </div>
                )}

                <div className="flex justify-center gap-4 mb-5">
                  <div className="flex flex-col items-center px-4 py-2 bg-[#FFE600] border-[3px] border-black shadow-[4px_4px_0_0_#000] rounded-2xl">
                    <span className="inline-flex items-center gap-1 font-mono text-lg font-extrabold leading-none">
                      {profile.karma ?? 0}
                      <Star className="w-4 h-4 fill-black" strokeWidth={2.2} />
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest mt-1">Karma</span>
                  </div>
                  <div className="flex flex-col items-center px-4 py-2 bg-[#00E5FF] border-[3px] border-black shadow-[4px_4px_0_0_#000] rounded-2xl">
                    <span className="inline-flex items-center gap-1 font-mono text-lg font-extrabold leading-none">
                      {profile.friendsCount ?? 0}
                      <Users className="w-4 h-4" strokeWidth={2.5} />
                    </span>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-widest mt-1">Network</span>
                  </div>
                </div>

                {profile.degree && (
                  <div className="px-3 py-2 mb-3 text-xs font-bold uppercase bg-gray-100 border-2 border-black rounded-xl">
                    {profile.degree}{profile.graduationYear ? ` • Class of ${profile.graduationYear}` : ''}
                  </div>
                )}

                {profile.bio && (
                  <p className="mb-4 text-sm font-medium italic text-gray-700 border-l-4 border-black pl-3 text-left">
                    &ldquo;{profile.bio}&rdquo;
                  </p>
                )}

                {(profile.studyGoals?.length > 0 || profile.techStack?.length > 0) && (
                  <div className="flex flex-wrap justify-center gap-2 mb-5">
                    {profile.studyGoals?.map((goal, i) => (
                      <span key={`goal-${i}`} className="px-2 py-1 text-xs font-bold bg-[#A3E635] border-2 border-black rounded-md">
                        {goal}
                      </span>
                    ))}
                    {profile.techStack?.map((tech, i) => (
                      <span key={`tech-${i}`} className="px-2 py-1 text-xs font-bold bg-[#00E5FF]/60 border-2 border-black rounded-md">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {profile.leetcodeStats?.totalSolved > 0 && (
                  <LeetCodeCard
                    leetcodeUsername={profile.leetcodeUsername}
                    stats={profile.leetcodeStats}
                    compact
                  />
                )}

                <div className="flex flex-col gap-2">
                  {profile.relationship === 'none' && (
                    <button
                      onClick={handleAddFriend}
                      disabled={busy}
                      className="w-full px-4 py-3 text-sm font-bold text-black uppercase bg-[#A3E635] rounded-xl nb-btn disabled:opacity-60"
                    >
                      {busy ? 'Sending...' : 'Add Friend (+2 Karma)'}
                    </button>
                  )}
                  {profile.relationship === 'sent' && (
                    <button
                      disabled
                      className="w-full px-4 py-3 text-sm font-bold text-gray-600 uppercase bg-gray-200 border-2 border-black rounded-xl"
                    >
                      Request Sent
                    </button>
                  )}
                  {profile.relationship === 'received' && (
                    <button
                      onClick={handleAcceptFriend}
                      disabled={busy}
                      className="w-full px-4 py-3 text-sm font-bold text-black uppercase bg-[#A3E635] rounded-xl nb-btn disabled:opacity-60"
                    >
                      {busy ? 'Accepting...' : 'Accept Request'}
                    </button>
                  )}
                  {profile.relationship === 'friend' && (
                    <button
                      onClick={handleMessage}
                      className="w-full px-4 py-3 text-sm font-bold text-black uppercase bg-[#00E5FF] rounded-xl nb-btn"
                    >
                      Message @{profile.username}
                    </button>
                  )}
                  <button
                    onClick={onClose}
                    className="w-full px-4 py-3 text-sm font-bold text-white uppercase bg-black rounded-xl nb-btn"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
