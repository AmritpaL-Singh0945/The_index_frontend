import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { setToken } from '../utils/auth';

export default function GoogleAuthButton({ label = 'continue_with', onError }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [buttonWidth, setButtonWidth] = useState(260);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Measure available container width so Google's iframe never overflows on mobile
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const updateWidth = () => {
      const next = Math.min(320, Math.max(200, Math.floor(el.getBoundingClientRect().width)));
      setButtonWidth((prev) => (Math.abs(prev - next) >= 4 ? next : prev));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential;
    if (!credential) {
      onError?.('Google did not return a login credential. Please try again.');
      return;
    }

    setLoading(true);
    onError?.('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/users/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential })
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.token) {
        setToken(data.token);
        navigate(data.isNewUser ? '/profile' : '/dashboard');
      } else {
        onError?.(data.message || 'Google Sign-In failed. Please try again.');
      }
    } catch {
      onError?.('Cannot connect to the server. It may be waking up or offline.');
    } finally {
      setLoading(false);
    }
  };

  if (!googleClientId) {
    return (
      <div className="w-full px-4 py-3 text-xs font-bold text-center text-gray-600 bg-gray-100 border-2 border-dashed border-gray-400 rounded-xl">
        Google Sign-In ready — add <code className="px-1 bg-white border border-gray-300 rounded">VITE_GOOGLE_CLIENT_ID</code> to enable.
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex flex-col items-center w-full max-w-full overflow-hidden">
      <div className={`flex justify-center w-full max-w-full overflow-hidden transition-opacity ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
        <GoogleLogin
          key={buttonWidth}
          onSuccess={handleSuccess}
          onError={() => onError?.('Google Sign-In popup failed or was closed.')}
          text={label}
          theme="outline"
          size="large"
          shape="pill"
          width={String(buttonWidth)}
        />
      </div>
      {loading && (
        <p className="mt-2 text-xs font-bold text-gray-600">Signing you in with Google...</p>
      )}
    </div>
  );
}
