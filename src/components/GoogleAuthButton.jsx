import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { setToken } from '../utils/auth';

export default function GoogleAuthButton({ label = 'continue_with', onError }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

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
    <div className="flex flex-col items-center w-full">
      <div className={`flex justify-center w-full transition-opacity ${loading ? 'opacity-60 pointer-events-none' : ''}`}>
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => onError?.('Google Sign-In popup failed or was closed.')}
          text={label}
          theme="outline"
          size="large"
          shape="pill"
          width="320"
        />
      </div>
      {loading && (
        <p className="mt-2 text-xs font-bold text-gray-600">Signing you in with Google...</p>
      )}
    </div>
  );
}
