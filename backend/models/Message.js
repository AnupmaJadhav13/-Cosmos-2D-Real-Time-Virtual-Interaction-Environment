/**
 * Message Model
 * Saves chat messages to MongoDB when available,
 * falls back to in-memory storage otherwise.
 */

const mongoose = require('mongoose');

// ─── Mongoose Schema ──────────────────────────────────────────────────────────
const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    senderColor: { type: String, default: '#00ff88' },
    message: { type: String, required: true, maxlength: 500 },
    timestamp: { type: Number, default: Date.now },
  },
  { timestamps: true }
);

// Index for fast room lookups
messageSchema.index({ roomId: 1, timestamp: -1 });

const MessageModel = mongoose.model('Message', messageSchema);

// ─── In-Memory Fallback ───────────────────────────────────────────────────────
// Used when MongoDB is not connected
const inMemoryMessages = new Map(); // roomId → message[]
const MAX_IN_MEMORY = 100; // max messages per room in memory

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Save a chat message (MongoDB if available, else in-memory)
 */
const saveMessage = async (messageData) => {
  if (mongoose.connection.readyState === 1) {
    // MongoDB connected
    try {
      const msg = new MessageModel(messageData);
      await msg.save();
      return msg;
    } catch (err) {
      console.error('Failed to save message to MongoDB:', err.message);
    }
  }

  // Fallback: in-memory
  const { roomId } = messageData;
  if (!inMemoryMessages.has(roomId)) {
    inMemoryMessages.set(roomId, []);
  }
  const roomMessages = inMemoryMessages.get(roomId);
  roomMessages.push({ ...messageData, _id: Date.now().toString() });

  // Cap memory usage
  if (roomMessages.length > MAX_IN_MEMORY) {
    roomMessages.splice(0, roomMessages.length - MAX_IN_MEMORY);
  }

  return messageData;
};

/**
 * Get recent messages for a room (last 50)
 */
const getRecentMessages = async (roomId, limit = 50) => {
  if (mongoose.connection.readyState === 1) {
    try {
      return await MessageModel.find({ roomId })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
    } catch (err) {
      console.error('Failed to fetch messages:', err.message);
    }
  }

  // Fallback: in-memory
  const messages = inMemoryMessages.get(roomId) || [];
  return messages.slice(-limit).reverse();
};

module.exports = { saveMessage, getRecentMessages };
