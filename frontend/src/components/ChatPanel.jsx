/**
 * ChatPanel Component
 * The main chat UI that appears when users are in proximity.
 * Auto-scrolls, shows timestamps, animates messages.
 */

import { useState, useEffect, useRef, useCallback } from 'react';

const MAX_MSG_LENGTH = 500;

const formatTime = (timestamp) => {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const ChatPanel = ({ activeChat, messages, selfUser, onSendMessage, onClose }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when chat opens
  useEffect(() => {
    inputRef.current?.focus();
  }, [activeChat]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setInput('');
  }, [input, onSendMessage]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
    // Stop WASD from triggering movement while typing
    e.stopPropagation();
  };

  return (
    <div className="
      absolute right-4 top-4 bottom-14 z-20
      w-80 flex flex-col
      glass rounded-2xl overflow-hidden
      animate-slide-up glow-green
    ">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-cosmos-border flex-shrink-0">
        {/* Partner avatar */}
        <div
          className="w-8 h-8 rounded-full border-2 flex items-center justify-center flex-shrink-0"
          style={{
            borderColor: activeChat.partnerColor,
            backgroundColor: activeChat.partnerColor + '22',
          }}
        >
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: activeChat.partnerColor }}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-cosmos-text text-sm font-display font-bold truncate">
            {activeChat.partnerName}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-cosmos-accent animate-pulse" />
            <span className="text-cosmos-muted text-[10px] font-body">
              proximity chat · move away to close
            </span>
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="
            w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0
            text-cosmos-muted hover:text-cosmos-text hover:bg-cosmos-surface
            transition-all duration-200
          "
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* ── Messages Area ──────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-2 min-h-0">
        {messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-8">
            <div
              className="w-12 h-12 rounded-full border-2 flex items-center justify-center"
              style={{
                borderColor: activeChat.partnerColor,
                backgroundColor: activeChat.partnerColor + '11',
              }}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke={activeChat.partnerColor} strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <div className="text-center">
              <p className="text-cosmos-text text-sm font-body font-medium mb-1">
                You're connected!
              </p>
              <p className="text-cosmos-muted text-xs font-body">
                Say hello to {activeChat.partnerName}
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isSelf = msg.senderId === selfUser?.socketId;
            return (
              <MessageBubble
                key={`${msg.timestamp}-${idx}`}
                msg={msg}
                isSelf={isSelf}
              />
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* ── Input Area ─────────────────────────────────────────────── */}
      <div className="px-3 py-3 border-t border-cosmos-border flex-shrink-0">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MAX_MSG_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="
              flex-1 px-3 py-2 rounded-xl font-body text-sm text-cosmos-text
              bg-cosmos-bg border border-cosmos-border resize-none
              focus:outline-none focus:border-cosmos-accent focus:ring-1 focus:ring-cosmos-accent/20
              placeholder:text-cosmos-muted transition-all duration-200
              min-h-[36px] max-h-[80px]
            "
            style={{ height: 'auto' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="
              w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
              bg-cosmos-accent/10 border border-cosmos-accent/30 text-cosmos-accent
              hover:bg-cosmos-accent/20 hover:border-cosmos-accent
              disabled:opacity-30 disabled:cursor-not-allowed
              transition-all duration-200 active:scale-95
            "
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        {/* Character count */}
        {input.length > MAX_MSG_LENGTH * 0.8 && (
          <p className="text-right text-[10px] text-cosmos-muted mt-1 font-body">
            {input.length}/{MAX_MSG_LENGTH}
          </p>
        )}
      </div>
    </div>
  );
};

/** Single message bubble */
const MessageBubble = ({ msg, isSelf }) => (
  <div className={`flex flex-col message-in ${isSelf ? 'items-end' : 'items-start'}`}>
    {/* Sender name (only for others) */}
    {!isSelf && (
      <span className="text-[10px] font-display mb-0.5 px-1" style={{ color: msg.senderColor }}>
        {msg.senderName}
      </span>
    )}

    <div
      className={`
        max-w-[85%] px-3 py-2 rounded-2xl text-sm font-body leading-relaxed
        ${isSelf
          ? 'rounded-br-sm bg-cosmos-accent/15 border border-cosmos-accent/25 text-cosmos-accent'
          : 'rounded-bl-sm bg-cosmos-surface border border-cosmos-border text-cosmos-text'
        }
      `}
    >
      {msg.message}
    </div>

    <span className="text-[10px] text-cosmos-muted font-body mt-0.5 px-1">
      {formatTime(msg.timestamp)}
    </span>
  </div>
);

export default ChatPanel;
