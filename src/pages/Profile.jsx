import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { motion } from 'framer-motion';

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  
  // State for read-only fields and arrays
  const [email, setEmail] = useState('');
  const [friends, setFriends] = useState([]);
  
  const [formData, setFormData] = useState({
    username: '',
    displayName: '',
    degree: '',
    graduationYear: '',
    techStack: '',
    studyGoals: '',
    bio: '',
    githubLink: ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
          const data = await response.json();
          // Set editable form data
          setFormData({
            username: data.username || '',
            displayName: data.displayName || '',
            degree: data.degree || '',
            graduationYear: data.graduationYear || '',
            techStack: data.techStack ? data.techStack.join(', ') : '',
            studyGoals: data.studyGoals ? data.studyGoals.join(', ') : '',
            bio: data.bio || '',
            githubLink: data.githubLink || ''
          });
          
          // Set read-only and management data
          setEmail(data.email || 'No email attached');
          setFriends(data.friends || []);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('Saving Stats...');

    const token = localStorage.getItem('token');
    const techArray = formData.techStack.split(',').map(item => item.trim()).filter(i => i);
    const goalsArray = formData.studyGoals.split(',').map(item => item.trim()).filter(i => i);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          techStack: techArray,
          studyGoals: goalsArray
        })
      });

      if (response.ok) {
        setMessage('Stats Updated! 🚀');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Failed to update.');
      }
    } catch (error) {
      setMessage('Server error.');
    }
  };

  // Handle removing a friend
  const handleRemoveFriend = async (friendUsername) => {
    const confirmRemove = window.confirm(`Are you sure you want to remove @${friendUsername} from your network?`);
    if (!confirmRemove) return;

    const token = localStorage.getItem('token');
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/remove-friend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ targetUsername: friendUsername })
      });

      if (response.ok) {
        setFriends(friends.filter(f => f !== friendUsername));
        setMessage(`Removed @${friendUsername} from your network.`);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Failed to remove friend.');
      }
    } catch (error) {
      setMessage('Server error while removing friend.');
    }
  };

  if (loading) return <div className="flex items-center justify-center min-h-screen text-2xl font-black bg-[#F4F4F0]">Booting up...</div>;

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex-grow w-full max-w-6xl px-4 py-8 mx-auto md:py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">My Stats.</h1>
          <p className="mt-2 text-lg font-medium text-gray-600">Customize how you appear in the Buddy Finder.</p>
        </motion.div>

        {message && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`p-4 mb-8 text-lg font-bold border-4 rounded-2xl ${message.includes('🚀') ? 'bg-green-300 border-black' : 'bg-yellow-300 border-black'}`}>
            {message}
          </motion.div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row">
          
          {/* LEFT COLUMN: THE ID CARD PREVIEW */}
          <div className="w-full lg:w-1/3">
            <div className="sticky p-6 bg-white border-4 border-black top-24 rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex flex-col items-center text-center">
              <div className="flex items-center justify-center w-24 h-24 mb-4 text-5xl bg-pink-300 border-4 border-black rounded-full shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                👾
              </div>
              
              <h2 className="text-2xl font-black">{formData.displayName || formData.username || 'Student'}</h2>
              <p className="font-bold text-gray-500">@{formData.username || 'username'}</p>
              
              <div className="w-full px-4 py-2 mt-4 text-sm font-bold bg-blue-100 border-2 border-black rounded-xl">
                {formData.degree || 'Degree Unknown'} • Class of {formData.graduationYear || '??'}
              </div>

              {formData.bio && (
                <p className="mt-4 text-sm font-medium italic text-gray-700">"{formData.bio}"</p>
              )}

              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {(formData.techStack ? formData.techStack.split(',') : []).slice(0, 3).map((tech, idx) => (
                  tech.trim() && (
                    <span key={idx} className="px-3 py-1 text-xs font-bold bg-yellow-200 border-2 border-black rounded-full shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                      {tech.trim()}
                    </span>
                  )
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: THE EDIT FORM & NETWORK MANAGER */}
          <div className="w-full lg:w-2/3 flex flex-col gap-8">
            
            <form onSubmit={handleSubmit} className="flex flex-col gap-6 p-6 md:p-8 bg-white border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              
              {/* SECTION 1: Identity */}
              <div className="p-5 bg-pink-100 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-xl font-black">Identity</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  
                  {/* NEW: Read-Only Email Field */}
                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-sm font-bold">Email Address</label>
                    <input 
                      type="text" 
                      value={email} 
                      readOnly 
                      disabled
                      title="Email cannot be changed"
                      className="px-4 py-3 font-medium transition-all bg-gray-200 border-2 border-gray-400 text-gray-500 outline-none rounded-xl cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-sm font-bold">Display Name</label>
                    <input type="text" name="displayName" value={formData.displayName} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="Your real name or alias" />
                  </div>
                  <div className="flex flex-col text-left md:col-span-2">
                    <label className="mb-1 text-sm font-bold">Bio</label>
                    <textarea name="bio" value={formData.bio} onChange={handleChange} rows="2"
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="Locking in for finals..."></textarea>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Academics */}
              <div className="p-5 bg-blue-100 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-xl font-black">Academics</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-sm font-bold">Degree / Program</label>
                    <input type="text" name="degree" value={formData.degree} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="e.g., B.Sc. Computer Science" />
                  </div>
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-sm font-bold">Graduation Year</label>
                    <input type="number" name="graduationYear" value={formData.graduationYear} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="e.g., 2028" />
                  </div>
                </div>
              </div>

              {/* SECTION 3: The Stack & Goals */}
              <div className="p-5 bg-yellow-100 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-xl font-black">Tech & Goals</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-sm font-bold">Tech Stack (comma separated)</label>
                    <input type="text" name="techStack" value={formData.techStack} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="e.g., React, Django, Java, Python, C++" />
                  </div>
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-sm font-bold">Study Goals (comma separated)</label>
                    <input type="text" name="studyGoals" value={formData.studyGoals} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="e.g., DBMS, Operating Systems, Data Structures" />
                  </div>
                  <div className="flex flex-col text-left">
                    <label className="mb-1 text-sm font-bold">GitHub Link</label>
                    <input type="url" name="githubLink" value={formData.githubLink} onChange={handleChange}
                      className="px-4 py-3 font-medium transition-all bg-white border-2 border-black outline-none rounded-xl focus:shadow-[4px_4px_0px_0px_#A3E635]"
                      placeholder="https://github.com/..." />
                  </div>
                </div>
              </div>

              <button type="submit"
                className="w-full px-5 py-4 mt-2 text-xl font-black text-white transition-all bg-black border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_#A3E635] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#A3E635]"
              >
                SAVE STATS
              </button>

            </form>

            {/* NEW SECTION 4: Network Management */}
            <div className="flex flex-col p-6 md:p-8 bg-white border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
              <div className="p-5 bg-green-100 border-2 border-black rounded-2xl">
                <h3 className="mb-4 text-xl font-black">Manage Network</h3>
                <div className="flex flex-col gap-3 max-h-64 overflow-y-auto pr-2">
                  {friends.length === 0 ? (
                    <p className="text-sm font-bold text-gray-600 bg-white p-3 border-2 border-black rounded-xl">
                      No friends yet. Head to the Buddy Finder to build your network!
                    </p>
                  ) : (
                    friends.map((friend, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-white border-2 border-black rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 text-sm bg-pink-300 border-2 border-black rounded-full">👾</div>
                          <span className="font-bold text-lg">@{friend}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(friend)}
                          className="px-4 py-2 text-xs font-black text-white transition-all bg-red-500 border-2 border-black rounded-lg shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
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
        </div>
      </main>
    </div>
  );
}