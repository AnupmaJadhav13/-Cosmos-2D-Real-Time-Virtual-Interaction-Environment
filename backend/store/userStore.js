/**
 * In-Memory User Store
 * Manages all connected users, their positions, and proximity connections
 */

// Map of socketId → user object
const users = new Map();

// ─── User Management ──────────────────────────────────────────────────────────

/**
 * Add a new user to the store
 */
const addUser = ({ socketId, username, color, x, y }) => {
  const user = {
    socketId,
    username,
    color,
    x: x ?? Math.floor(Math.random() * 1400) + 100,
    y: y ?? Math.floor(Math.random() * 700) + 100,
    connections: new Set(), // set of socketIds this user is connected to
    joinedAt: Date.now(),
  };
  users.set(socketId, user);
  return user;
};

/**
 * Update a user's position
 */
const updatePosition = (socketId, x, y) => {
  const user = users.get(socketId);
  if (!user) return null;
  user.x = x;
  user.y = y;
  return user;
};

/**
 * Remove a user from the store
 */
const removeUser = (socketId) => {
  const user = users.get(socketId);
  if (!user) return null;

  // Remove this user from all other users' connection sets
  users.forEach((otherUser) => {
    otherUser.connections.delete(socketId);
  });

  users.delete(socketId);
  return user;
};

/**
 * Get a specific user
 */
const getUser = (socketId) => users.get(socketId);

/**
 * Get all users as a plain array (safe for socket emit)
 */
const getAllUsers = () => {
  return Array.from(users.values()).map(userToJSON);
};

/**
 * Convert user to JSON-safe object (Sets → Arrays)
 */
const userToJSON = (user) => ({
  socketId: user.socketId,
  username: user.username,
  color: user.color,
  x: user.x,
  y: user.y,
  connections: Array.from(user.connections),
});

// ─── Proximity Logic ──────────────────────────────────────────────────────────

const PROXIMITY_RADIUS = 150; // pixels

/**
 * Calculate Euclidean distance between two users
 */
const getDistance = (userA, userB) => {
  const dx = userA.x - userB.x;
  const dy = userA.y - userB.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/**
 * Recalculate proximity for a user after they move.
 * Returns lists of newly connected and newly disconnected users.
 */
const updateProximity = (movedSocketId) => {
  const movedUser = users.get(movedSocketId);
  if (!movedUser) return { connected: [], disconnected: [] };

  const connected = [];
  const disconnected = [];

  users.forEach((otherUser, otherId) => {
    if (otherId === movedSocketId) return;

    const dist = getDistance(movedUser, otherUser);
    const wasConnected = movedUser.connections.has(otherId);
    const isNowClose = dist < PROXIMITY_RADIUS;

    if (isNowClose && !wasConnected) {
      // New connection
      movedUser.connections.add(otherId);
      otherUser.connections.add(movedSocketId);
      connected.push(otherId);
    } else if (!isNowClose && wasConnected) {
      // Connection lost
      movedUser.connections.delete(otherId);
      otherUser.connections.delete(movedSocketId);
      disconnected.push(otherId);
    }
  });

  return { connected, disconnected };
};

/**
 * Get the room name for a proximity chat between two users
 * Sorted so roomId is deterministic regardless of which user queries it
 */
const getProximityRoomId = (socketIdA, socketIdB) => {
  return [socketIdA, socketIdB].sort().join('__');
};

module.exports = {
  addUser,
  updatePosition,
  removeUser,
  getUser,
  getAllUsers,
  updateProximity,
  getProximityRoomId,
  userToJSON,
  PROXIMITY_RADIUS,
};
