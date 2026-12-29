import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SearchX, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import AvatarBadge from '../components/AvatarBadge';
import { apiFetch } from '../utils/auth';
import { useToast } from '../context/ToastContext';

export default function BuddyFinder() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sentRequests, setSentRequests] = useState([]);
  const [sendingTo, setSendingTo] = useState(null);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('match'); // 'match' | 'karma'

  useEffect(() => {
    const fetchMatchesAndProfile = async () => {
      try {
        const [profileRes, matchesRes] = await Promise.all([
          apiFetch('/api/users/profile'),
          apiFetch('/api/users/find')
        ]);

        if (profileRes.ok && matchesRes.ok) {
          const profileData = await profileRes.json();
          const matchesData = await matchesRes.json();

          const friendsList = profileData.friends || [];
          const alreadySent = profileData.sentRequests || [];

          const filteredMatches = matchesData.filter(
            (user) => !friendsList.includes(user.username)
          );

          setMatches(filteredMatches);
          setSentRequests(alreadySent);
        } else {
          setError('Failed to load matches. Please try again.');
        }
      } catch {
        setError('Server error. Could not connect to the database.');
      } finally {
        setLoading(false);
      }
    };

    fetchMatchesAndProfile();
  }, []);

  const visibleMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? matches.filter((u) => {
          const haystack = [
            u.username,
            u.displayName,
            u.degree,
            u.campusName,
            ...(u.studyGoals || []),
            ...(u.techStack || [])
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        })
      : [...matches];

    if (sortBy === 'karma') {
      list.sort((a, b) => (b.karma || 0) - (a.karma || 0));
    } else {
      list.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
    }
    return list;
  }, [matches, query, sortBy]);

  const maxScore = useMemo(
    () => Math.max(4, ...matches.map((m) => m.matchScore || 0)),
    [matches]
  );

  const handleAddFriend = async (targetUsername) => {
    if (sentRequests.includes(targetUsername) || sendingTo === targetUsername) return;
    setSendingTo(targetUsername);

    try {
      const response = await apiFetch('/api/users/friend-request', {
        method: 'POST',
        body: JSON.stringify({ targetUsername })
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        setSentRequests((prev) => [...prev, targetUsername]);
        showToast(`Request sent to @${targetUsername}! +2 Karma (Total: ${data.newKarma})`, 'success');
      } else {
        showToast(data.message || 'Could not send request.', 'error');
      }
    } catch {
      showToast('Failed to send friend request.', 'error');
    } finally {
      setSendingTo(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-canvas text-black pb-24 md:pb-12">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl px-4 py-6 mx-auto md:px-8 md:py-10">
        {/* Header + Filter Controls */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5"
        >
          <div>
            <span className="inline-block px-3 py-1 mb-3 font-mono text-[10px] font-bold uppercase tracking-widest bg-[#00E5FF] border-2 border-black rounded-full">
              Campus Radar
            </span>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Buddy Finder.</h1>
            <p className="mt-1.5 text-base md:text-lg font-medium text-gray-600">
              Collectible player cards ranked by shared goals, tech stack & degree.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search DBMS, React, name..."
              className="px-4 py-2.5 text-sm font-bold bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000] outline-none sm:w-64"
            />
            <div className="flex gap-1 p-1 bg-white border-[3px] border-black rounded-2xl shadow-[3px_3px_0_0_#000]">
              <button
                onClick={() => setSortBy('match')}
                className={`px-3 py-1.5 text-xs font-bold uppercase rounded-xl transition-colors ${
                  sortBy === 'match' ? 'bg-[#A3E635] border-2 border-black' : 'text-gray-600'
                }`}
              >
                Best Match
              </button>
              <button
                onClick={() => setSortBy('karma')}
                className={`px-3 py-1.5 text-xs font-bold uppercase rounded-xl transition-colors ${
                  sortBy === 'karma' ? 'bg-[#FFE600] border-2 border-black' : 'text-gray-600'
                }`}
              >
                Top Karma
              </button>
            </div>
          </div>
        </motion.div>

        {error && (
          <div className="p-4 mb-8 text-base font-bold text-red-900 bg-red-300 border-[3px] border-black rounded-2xl shadow-[4px_4px_0_0_#000]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-white/70 border-[3px] border-black rounded-3xl animate-pulse" />
            ))}
          </div>
        ) : visibleMatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center w-full p-10 text-center bg-white rounded-3xl nb-card">
            <div className="w-16 h-16 mb-4 bg-gray-100 border-[3px] border-black rounded-2xl flex items-center justify-center">
              <SearchX className="w-8 h-8" strokeWidth={2.5} />
            </div>
            <h2 className="text-2xl font-bold">No matching buddies found.</h2>
            <p className="mt-2 font-medium text-gray-600 max-w-md">
              {query
                ? 'Try clearing your search filter.'
                : 'Add more study goals and tech stack tags to your Student ID to unlock better matches.'}
            </p>
            <button
              onClick={() => (query ? setQuery('') : navigate('/profile'))}
              className="mt-6 px-6 py-3 text-sm font-bold uppercase bg-[#A3E635] rounded-2xl nb-btn"
            >
              {query ? 'Clear Search' : 'Upgrade My ID →'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleMatches.map((user, index) => {
              const isSent = sentRequests.includes(user.username);
              const matchPct = Math.min(100, Math.round(((user.matchScore || 0) / maxScore) * 100));
              const headerColors = ['bg-[#A3E635]', 'bg-[#00E5FF]', 'bg-[#FF90E8]', 'bg-[#FFE600]'];
              const accent = headerColors[index % headerColors.length];

              return (
                <motion.div
                  key={user._id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.04, 0.3) }}
                  className="flex flex-col bg-white rounded-3xl nb-card nb-card-hover overflow-hidden"
                >
                  {/* Collectible Card Top Strip */}
                  <div className={`px-5 py-3 ${accent} border-b-[3px] border-black flex items-center justify-between`}>
                    <span className="font-mono text-xs font-extrabold uppercase tracking-wider">
                      +{user.matchScore || 0} Match Pts
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold px-2 py-0.5 bg-white border-2 border-black rounded-full">
                      {user.karma ?? 10}
                      <Star className="w-3 h-3 fill-[#FFE600]" strokeWidth={2.5} />
                    </span>
                  </div>

                  <div className="p-5 flex flex-col flex-grow">
                    {/* Identity Row */}
                    <div className="flex items-center gap-3.5 mb-4 min-w-0">
                      <AvatarBadge
                        name={user.displayName || user.username}
                        avatarUrl={user.avatarUrl}
                        className="w-14 h-14 text-xl rounded-2xl shadow-[2px_2px_0_0_#000]"
                        borderClass="border-[3px] border-black"
                      />
                      <div className="min-w-0">
                        <h3 className="text-xl font-bold leading-tight truncate">
                          {user.displayName || user.username}
                        </h3>
                        <p className="text-sm font-medium text-gray-500 truncate">@{user.username}</p>
                      </div>
                    </div>

                    {/* Compatibility Meter */}
                    <div className="mb-4">
                      <div className="flex justify-between font-mono text-[10px] font-bold uppercase text-gray-500 mb-1">
                        <span>Compatibility</span>
                        <span>{matchPct}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-gray-200 border-2 border-black rounded-full overflow-hidden">
                        <div
                          className="h-full bg-black transition-all duration-500"
                          style={{ width: `${Math.max(8, matchPct)}%` }}
                        />
                      </div>
                    </div>

                    {/* Academic Strip */}
                    <div className="px-3 py-2 mb-3 text-xs font-bold bg-[#F4F4F0] border-2 border-black rounded-xl">
                      {user.degree || 'Degree Unknown'}
                      {user.graduationYear ? ` • ’${String(user.graduationYear).slice(-2)}` : ''}
                      {user.campusName ? ` • ${user.campusName}` : ''}
                    </div>

                    {user.bio && (
                      <p className="mb-3 text-sm font-medium italic text-gray-700 line-clamp-2">
                        &ldquo;{user.bio}&rdquo;
                      </p>
                    )}

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 mb-5 flex-grow content-start">
                      {user.studyGoals?.map((goal, idx) => (
                        <span key={`g-${idx}`} className="px-2 py-0.5 text-[11px] font-bold bg-[#FF90E8]/60 border-2 border-black rounded-md">
                          {goal}
                        </span>
                      ))}
                      {user.techStack?.slice(0, 3).map((tech, idx) => (
                        <span key={`t-${idx}`} className="px-2 py-0.5 text-[11px] font-bold bg-[#00E5FF]/50 border-2 border-black rounded-md">
                          {tech}
                        </span>
                      ))}
                      {!user.studyGoals?.length && !user.techStack?.length && (
                        <span className="text-xs font-medium text-gray-400">No tags yet</span>
                      )}
                    </div>

                    <button
                      onClick={() => handleAddFriend(user.username)}
                      disabled={isSent || sendingTo === user.username}
                      className={`w-full py-3 text-sm font-bold uppercase rounded-2xl mt-auto ${
                        isSent
                          ? 'bg-gray-200 text-gray-500 border-[3px] border-black'
                          : 'bg-black text-[#A3E635] nb-btn-lime'
                      }`}
                    >
                      {isSent ? 'Request Sent' : sendingTo === user.username ? 'Sending...' : 'Add Buddy (+2 Karma)'}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
