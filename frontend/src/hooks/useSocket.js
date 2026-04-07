/**
 * useSocket Hook
 * Manages socket connection, user state, proximity, and chat.
 * This is the central state manager for Cosmos.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import socket from '../socket/socket';

export const useSocket = () => {
  // ── State ──────────────────────────────────────────────────────────────────
  const [connected, setConnected] = useState(false);
  const [selfUser, setSelfUser] = useState(null);
  const [users, setUsers] = useState({}); // { socketId: user }

  // Proximity connections: Map of socketId → { username, roomId, color }
  const [proximityConnections, setProximityConnections] = useState({});

  // Active chat: { roomId, partnerId, partnerName, partnerColor }
  const [activeChat, setActiveChat] = useState(null);

  // Messages per room: { roomId: [message, ...] }
  const [messages, setMessages] = useState({});

  // Connection status
  const [error, setError] = useState(null);
  const [ping, setPing] = useState(null);

  const pingInterval = useRef(null);

  // ── Connect / Disconnect ───────────────────────────────────────────────────

  const connect = useCallback((username, color) => {
    if (socket.connected) return;

    socket.connect();

    socket.once('connect', () => {
      setConnected(true);
      setError(null);
      socket.emit('user-join', { username, color });
    });
  }, []);

  const disconnect = useCallback(() => {
    socket.disconnect();
  }, []);

  // ── Position Updates ───────────────────────────────────────────────────────

  const emitMove = useCallback((x, y) => {
    if (!socket.connected) return;
    socket.emit('user-move', { x: Math.round(x), y: Math.round(y) });
  }, []);

  // ── Chat ───────────────────────────────────────────────────────────────────

  const sendMessage = useCallback((message) => {
    if (!activeChat?.roomId || !message.trim()) return;
    socket.emit('chat-message', {
      roomId: activeChat.roomId,
      message: message.trim(),
    });
  }, [activeChat]);

  const openChat = useCallback((partnerId) => {
    setProximityConnections((prev) => {
      const conn = prev[partnerId];
      if (conn) {
        setActiveChat({
          roomId: conn.roomId,
          partnerId,
          partnerName: conn.username,
          partnerColor: conn.color,
        });
      }
      return prev;
    });
  }, []);

  const closeChat = useCallback(() => {
    setActiveChat(null);
  }, []);

  // ── Socket Event Listeners ─────────────────────────────────────────────────

  useEffect(() => {
    // ── Initial state ────────────────────────────────────────────────────────
    socket.on('init-state', ({ self, users: allUsers }) => {
      setSelfUser(self);
      const userMap = {};
      allUsers.forEach((u) => { userMap[u.socketId] = u; });
      setUsers(userMap);
    });

    // ── New user joined ──────────────────────────────────────────────────────
    socket.on('user-joined', (user) => {
      setUsers((prev) => ({ ...prev, [user.socketId]: user }));
    });

    // ── User moved ───────────────────────────────────────────────────────────
    socket.on('user-moved', ({ socketId, x, y }) => {
      setUsers((prev) => {
        if (!prev[socketId]) return prev;
        return {
          ...prev,
          [socketId]: { ...prev[socketId], x, y },
        };
      });
    });

    // ── User left ────────────────────────────────────────────────────────────
    socket.on('user-left', ({ socketId }) => {
      setUsers((prev) => {
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
      // Remove from proximity connections
      setProximityConnections((prev) => {
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
      // Close chat if it was with this user
      setActiveChat((prev) => {
        if (prev?.partnerId === socketId) return null;
        return prev;
      });
    });

    // ── Proximity connected ──────────────────────────────────────────────────
    socket.on('proximity-connected', ({ userId, username, roomId }) => {
      // Get the other user's color from users map
      setUsers((currentUsers) => {
        const otherUser = currentUsers[userId];
        const color = otherUser?.color || '#00ff88';

        setProximityConnections((prev) => ({
          ...prev,
          [userId]: { username, roomId, color },
        }));

        return currentUsers; // no change to users
      });
    });

    // ── Proximity disconnected ───────────────────────────────────────────────
    socket.on('proximity-disconnected', ({ userId }) => {
      setProximityConnections((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
      // Close chat if it was with this user
      setActiveChat((prev) => {
        if (prev?.partnerId === userId) return null;
        return prev;
      });
    });

    // ── Chat message ─────────────────────────────────────────────────────────
    socket.on('chat-message', (messageData) => {
      const { roomId } = messageData;
      setMessages((prev) => ({
        ...prev,
        [roomId]: [...(prev[roomId] || []), messageData],
      }));
    });

    // ── Connection lifecycle ─────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      setConnected(false);
      setUsers({});
      setProximityConnections({});
      setActiveChat(null);
      if (reason === 'io server disconnect') {
        setError('Disconnected by server');
      }
    });

    socket.on('connect_error', (err) => {
      setError(`Connection failed: ${err.message}`);
      setConnected(false);
    });

    socket.on('error', ({ message }) => {
      setError(message);
    });

    // ── Cleanup ──────────────────────────────────────────────────────────────
    return () => {
      socket.off('init-state');
      socket.off('user-joined');
      socket.off('user-moved');
      socket.off('user-left');
      socket.off('proximity-connected');
      socket.off('proximity-disconnected');
      socket.off('chat-message');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('error');
    };
  }, []);

  // ── Ping measurement ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!connected) return;

    pingInterval.current = setInterval(() => {
      const start = Date.now();
      socket.emit('ping', () => {
        setPing(Date.now() - start);
      });
    }, 3000);

    return () => clearInterval(pingInterval.current);
  }, [connected]);

  // ── Derived state ──────────────────────────────────────────────────────────
  const connectionCount = Object.keys(proximityConnections).length;
  const activeMessages = activeChat ? (messages[activeChat.roomId] || []) : [];
  const userCount = Object.keys(users).length;

  return {
    // State
    connected,
    selfUser,
    users,
    proximityConnections,
    activeChat,
    activeMessages,
    connectionCount,
    userCount,
    error,
    ping,
    // Actions
    connect,
    disconnect,
    emitMove,
    sendMessage,
    openChat,
    closeChat,
  };
};
