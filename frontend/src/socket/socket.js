/**
 * Socket Singleton
 * Creates a single Socket.IO client instance shared across the app.
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

// Create socket but don't connect immediately (autoConnect: false)
const socket = io(SOCKET_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  timeout: 10000,
  transports: ['websocket', 'polling'],
});

// ── Debug logging in development ──────────────────────────────────
if (import.meta.env.DEV) {
  socket.onAny((event, ...args) => {
    console.debug(`[Socket ←] ${event}`, args);
  });

  socket.onAnyOutgoing((event, ...args) => {
    console.debug(`[Socket →] ${event}`, args);
  });
}

export default socket;
