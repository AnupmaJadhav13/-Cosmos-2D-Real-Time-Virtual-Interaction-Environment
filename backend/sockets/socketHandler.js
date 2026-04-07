/**
 * Socket Event Handler
 * Manages all real-time events: join, move, chat, disconnect
 */

const {
  addUser,
  updatePosition,
  removeUser,
  getUser,
  getAllUsers,
  updateProximity,
  getProximityRoomId,
  userToJSON,
} = require('../store/userStore');

const { saveMessage, getRecentMessages } = require('../models/Message');

/**
 * Register all socket events on connection
 */
const handleSocketEvents = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ── user-join ────────────────────────────────────────────────────────────
    socket.on('user-join', ({ username, color }) => {
      try {
        // Create user with random spawn position
        const user = addUser({
          socketId: socket.id,
          username: username || `User_${socket.id.slice(0, 4)}`,
          color: color || '#00ff88',
        });

        console.log(`👤 ${user.username} joined (${socket.id})`);

        // Tell the joining user about all existing users + themselves
        socket.emit('init-state', {
          self: userToJSON(user),
          users: getAllUsers(),
        });

        // Tell everyone else about the new user
        socket.broadcast.emit('user-joined', userToJSON(user));
      } catch (err) {
        console.error('Error in user-join:', err);
        socket.emit('error', { message: 'Failed to join cosmos' });
      }
    });

    // ── user-move ────────────────────────────────────────────────────────────
    socket.on('user-move', ({ x, y }) => {
      try {
        const user = updatePosition(socket.id, x, y);
        if (!user) return;

        // Broadcast new position to all other clients
        socket.broadcast.emit('user-moved', {
          socketId: socket.id,
          x,
          y,
        });

        // Recalculate proximity and emit connection changes
        const { connected, disconnected } = updateProximity(socket.id);

        // Handle new proximity connections
        connected.forEach((otherId) => {
          const roomId = getProximityRoomId(socket.id, otherId);
          const otherSocket = io.sockets.sockets.get(otherId);

          // Both users join the proximity chat room
          socket.join(roomId);
          if (otherSocket) otherSocket.join(roomId);

          // Notify both users they are now connected
          const otherUser = getUser(otherId);
          const thisUser = getUser(socket.id);

          socket.emit('proximity-connected', {
            userId: otherId,
            username: otherUser?.username,
            roomId,
          });
          if (otherSocket) {
            otherSocket.emit('proximity-connected', {
              userId: socket.id,
              username: thisUser?.username,
              roomId,
            });
          }

          console.log(`🔗 Proximity: ${thisUser?.username} ↔ ${otherUser?.username}`);
        });

        // Handle proximity disconnections
        disconnected.forEach((otherId) => {
          const roomId = getProximityRoomId(socket.id, otherId);
          const otherSocket = io.sockets.sockets.get(otherId);

          // Both users leave the chat room
          socket.leave(roomId);
          if (otherSocket) otherSocket.leave(roomId);

          // Notify both users they are now disconnected
          socket.emit('proximity-disconnected', {
            userId: otherId,
            roomId,
          });
          if (otherSocket) {
            otherSocket.emit('proximity-disconnected', {
              userId: socket.id,
              roomId,
            });
          }

          const thisUser = getUser(socket.id);
          const otherUser = getUser(otherId);
          console.log(`💔 Disconnected: ${thisUser?.username} ↔ ${otherUser?.username}`);
        });
      } catch (err) {
        console.error('Error in user-move:', err);
      }
    });

    // ── chat-message ─────────────────────────────────────────────────────────
    socket.on('chat-message', ({ roomId, message }) => {
      try {
        if (!message?.trim() || !roomId) return;

        const user = getUser(socket.id);
        if (!user) return;

        // Verify sender is actually in this room
        if (!socket.rooms.has(roomId)) {
          socket.emit('error', { message: 'You are not in this chat room' });
          return;
        }

        const messageData = {
          roomId,
          senderId: socket.id,
          senderName: user.username,
          senderColor: user.color,
          message: message.trim().slice(0, 500), // limit message length
          timestamp: Date.now(),
        };

        // Save to DB (non-blocking)
        saveMessage(messageData).catch(() => {}); // silently fail if no DB

        // Emit to everyone in the room (including sender)
        io.to(roomId).emit('chat-message', messageData);
      } catch (err) {
        console.error('Error in chat-message:', err);
      }
    });

    // ── user-disconnect ───────────────────────────────────────────────────────
    socket.on('disconnect', (reason) => {
      try {
        const user = removeUser(socket.id);
        if (!user) return;

        console.log(`👋 ${user.username} disconnected (${reason})`);

        // Notify all other users
        io.emit('user-left', { socketId: socket.id });
      } catch (err) {
        console.error('Error in disconnect:', err);
      }
    });

    // ── ping (latency check) ──────────────────────────────────────────────────
    socket.on('ping', (cb) => {
      if (typeof cb === 'function') cb();
    });
  });
};

module.exports = { handleSocketEvents };
