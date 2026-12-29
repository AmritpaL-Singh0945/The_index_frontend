import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { getToken, isTokenValid } from '../utils/auth';

const SocketContext = createContext({ socket: null, isConnected: false });

export function SocketProvider({ children }) {
  const [token, setTokenState] = useState(() => (isTokenValid() ? getToken() : null));
  const [isConnected, setIsConnected] = useState(false);

  // Sync token whenever auth changes in this tab or another tab
  useEffect(() => {
    const syncAuth = () => {
      const next = getToken();
      setTokenState(isTokenValid(next) ? next : null);
    };

    window.addEventListener('the-index-auth-change', syncAuth);
    window.addEventListener('storage', syncAuth);
    return () => {
      window.removeEventListener('the-index-auth-change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  // Create ONE authenticated socket instance only while logged in
  const socket = useMemo(() => {
    if (!token) return null;
    return io(import.meta.env.VITE_API_URL, {
      auth: { token },
      autoConnect: false,
      reconnectionAttempts: 10
    });
  }, [token]);

  useEffect(() => {
    if (!socket) return undefined;

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [socket]);

  return (
    <SocketContext.Provider value={{ socket, isConnected: Boolean(socket) && isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  return useContext(SocketContext);
}
