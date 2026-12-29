import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import GoogleAuthButton from '../components/GoogleAuthButton';

function EyeIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    studyGoals: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const strongPasswordRegex = /^(?=.*\d).{8,}$/;
    if (!strongPasswordRegex.test(formData.password)) {
      setError('Password must be at least 8 characters long and contain at least one number.');
      return;
    }

    const goalsArray = formData.studyGoals.split(',').map((goal) => goal.trim()).filter(Boolean);
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          studyGoals: goalsArray
        })
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.token) {
        localStorage.setItem('token', data.token);
        navigate('/dashboard');
      } else {
        setError(data.message || 'Failed to register.');
      }
    } catch {
      setError('Cannot connect to the server. Is your backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F4F0] text-black font-sans selection:bg-black selection:text-white">
      <Navbar />

      <main className="flex flex-col items-center justify-center flex-grow px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md p-6 bg-white border-4 border-black md:p-8 rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
        >
          <h2 className="mb-2 text-3xl font-black md:text-4xl">Join The Index.</h2>
          <p className="mb-6 font-medium text-gray-600">Create an account to find your study rhythm.</p>

          {error && (
            <div className="p-3 mb-4 text-sm font-bold text-red-800 bg-red-200 border-2 border-red-800 rounded-xl">
              {error}
            </div>
          )}

          <GoogleAuthButton label="signup_with" onError={setError} />

          <div className="flex items-center gap-3 my-5">
            <div className="flex-grow h-0.5 bg-gray-300" />
            <span className="text-xs font-black tracking-widest text-gray-400 uppercase">or email</span>
            <div className="flex-grow h-0.5 bg-gray-300" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col text-left">
              <label className="mb-1 text-sm font-bold">Username</label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                className="px-4 py-3 font-medium transition-all bg-gray-100 border-2 border-black outline-none rounded-xl focus:bg-white focus:shadow-[4px_4px_0px_0px_#A3E635]"
                placeholder="Your Username"
              />
            </div>

            <div className="flex flex-col text-left">
              <label className="mb-1 text-sm font-bold">College Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="px-4 py-3 font-medium transition-all bg-gray-100 border-2 border-black outline-none rounded-xl focus:bg-white focus:shadow-[4px_4px_0px_0px_#A3E635]"
                placeholder="student@chitkara.edu.in"
              />
            </div>

            <div className="flex flex-col text-left">
              <label className="mb-1 text-sm font-bold">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 pr-12 font-medium transition-all bg-gray-100 border-2 border-black outline-none rounded-xl focus:bg-white focus:shadow-[4px_4px_0px_0px_#A3E635]"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute text-gray-500 transition-colors right-4 top-3.5 hover:text-black"
                >
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <div className="flex flex-col text-left">
              <label className="mb-1 text-sm font-bold">Confirm Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 font-medium transition-all bg-gray-100 border-2 border-black outline-none rounded-xl focus:bg-white focus:shadow-[4px_4px_0px_0px_#A3E635]"
                placeholder="••••••••"
              />
            </div>

            <div className="flex flex-col text-left">
              <label className="mb-1 text-sm font-bold">Study Goals (comma separated)</label>
              <input
                type="text"
                name="studyGoals"
                value={formData.studyGoals}
                onChange={handleChange}
                className="px-4 py-3 font-medium transition-all bg-gray-100 border-2 border-black outline-none rounded-xl focus:bg-white focus:shadow-[4px_4px_0px_0px_#A3E635]"
                placeholder="e.g. Operating Systems, DBMS, React"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-3 mt-4 text-lg font-bold text-white transition-all bg-black border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_#A3E635] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#A3E635] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0"
            >
              {loading ? 'Creating Account...' : 'Sign Up'}
            </button>
          </form>

          <p className="mt-6 text-sm font-bold text-center text-gray-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-black underline decoration-2 underline-offset-2 hover:text-[#A3E635] transition-colors"
            >
              Log in here.
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}
