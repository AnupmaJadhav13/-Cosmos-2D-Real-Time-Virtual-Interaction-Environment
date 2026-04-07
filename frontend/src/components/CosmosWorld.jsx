/**
 * CosmosWorld Component
 * The main game screen. Renders the PixiJS canvas + all UI overlays.
 */

import { useRef, useCallback } from 'react';
import { usePixiEngine } from '../hooks/usePixiEngine';
import HUD from './HUD';
import ChatPanel from './ChatPanel';
import ProximityPanel from './ProximityPanel';
import ConnectionOverlay from './ConnectionOverlay';

const CosmosWorld = ({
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
  emitMove,
  sendMessage,
  openChat,
  closeChat,
  disconnect,
}) => {
  const canvasContainerRef = useRef(null);

  // Handle clicking on another avatar → open chat if connected
  const handleAvatarClick = useCallback(
    (socketId) => {
      if (proximityConnections[socketId]) {
        openChat(socketId);
      }
    },
    [proximityConnections, openChat]
  );

  // Initialize PixiJS engine
  usePixiEngine({
    containerRef: canvasContainerRef,
    selfUser,
    users,
    proximityConnections,
    emitMove,
    onAvatarClick: handleAvatarClick,
  });

  return (
    <div className="w-full h-full relative bg-cosmos-bg overflow-hidden">
      {/* ── PixiJS Canvas ────────────────────────────────────────── */}
      <div
        id="cosmos-canvas"
        ref={canvasContainerRef}
        className="absolute inset-0 w-full h-full"
        style={{ cursor: 'crosshair' }}
      />

      {/* ── Connection / loading overlay ──────────────────────────── */}
      {!connected && <ConnectionOverlay error={error} />}

      {/* ── HUD (top-left stats) ───────────────────────────────────── */}
      {connected && (
        <HUD
          selfUser={selfUser}
          userCount={userCount}
          connectionCount={connectionCount}
          ping={ping}
          onDisconnect={disconnect}
        />
      )}

      {/* ── Proximity panel (bottom-left connections list) ─────────── */}
      {connected && connectionCount > 0 && (
        <ProximityPanel
          proximityConnections={proximityConnections}
          activeChat={activeChat}
          onOpenChat={openChat}
        />
      )}

      {/* ── Chat panel (right side, when in proximity) ─────────────── */}
      {connected && activeChat && (
        <ChatPanel
          activeChat={activeChat}
          messages={activeMessages}
          selfUser={selfUser}
          onSendMessage={sendMessage}
          onClose={closeChat}
        />
      )}

      {/* ── Controls hint (bottom center) ──────────────────────────── */}
      {connected && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="glass rounded-full px-4 py-1.5 flex items-center gap-3">
            <span className="text-cosmos-muted text-xs font-display">
              WASD / ↑↓←→ to move
            </span>
            <span className="text-cosmos-border">·</span>
            <span className="text-cosmos-muted text-xs font-display">
              approach others to chat
            </span>
          </div>
        </div>
      )}

      {/* ── Proximity toast notifications ──────────────────────────── */}
      {connected && connectionCount > 0 && !activeChat && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 animate-slide-up pointer-events-none">
          <div className="glass rounded-xl px-5 py-2.5 flex items-center gap-2 glow-green">
            <div className="w-2 h-2 rounded-full bg-cosmos-accent animate-pulse" />
            <span className="text-cosmos-accent text-xs font-display tracking-wide">
              {connectionCount} user{connectionCount > 1 ? 's' : ''} nearby — click to chat
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CosmosWorld;
