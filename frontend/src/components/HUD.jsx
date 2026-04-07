/**
 * HUD Component
 * Displays: username, world stats, ping, disconnect button.
 */

import { useState } from 'react';

const HUD = ({ selfUser, userCount, connectionCount, ping, onDisconnect }) => {
  const [showConfirm, setShowConfirm] = useState(false);

  const pingColor =
    ping === null ? 'text-cosmos-muted' :
    ping < 80    ? 'text-cosmos-accent' :
    ping < 200   ? 'text-yellow-400' :
                   'text-red-400';

  return (
    <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 animate-fade-in">
      {/* Main card */}
      <div className="glass rounded-xl px-4 py-3 min-w-[200px]">
        {/* User info */}
        <div className="flex items-center gap-2 mb-3">
          <div
            className="w-3 h-3 rounded-full flex-shrink-0 animate-pulse"
            style={{ backgroundColor: selfUser?.color || '#00ff88' }}
          />
          <span className="text-cosmos-text font-display text-sm font-bold truncate max-w-[140px]">
            {selfUser?.username || '...'}
          </span>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Online" value={userCount} />
          <Stat label="Nearby" value={connectionCount} highlight={connectionCount > 0} />
          <Stat
            label="Ping"
            value={ping !== null ? `${ping}ms` : '—'}
            className={pingColor}
          />
          <Stat label="World" value="Cosmos-1" />
        </div>
      </div>

      {/* Disconnect button */}
      {!showConfirm ? (
        <button
          onClick={() => setShowConfirm(true)}
          className="
            glass rounded-xl px-4 py-2 text-xs font-display text-cosmos-muted
            hover:text-red-400 hover:border-red-500/30 transition-all duration-200
            tracking-widest uppercase text-center
          "
        >
          Leave Cosmos
        </button>
      ) : (
        <div className="glass rounded-xl px-4 py-2 flex gap-2 items-center">
          <span className="text-cosmos-muted text-xs font-body flex-1">Sure?</span>
          <button
            onClick={() => { onDisconnect(); window.location.reload(); }}
            className="text-red-400 text-xs font-display hover:text-red-300 transition-colors"
          >
            Yes
          </button>
          <span className="text-cosmos-border">·</span>
          <button
            onClick={() => setShowConfirm(false)}
            className="text-cosmos-muted text-xs font-display hover:text-cosmos-text transition-colors"
          >
            No
          </button>
        </div>
      )}
    </div>
  );
};

/** Small stat block */
const Stat = ({ label, value, highlight, className }) => (
  <div className="flex flex-col">
    <span className="text-cosmos-muted text-[10px] font-display uppercase tracking-widest">
      {label}
    </span>
    <span
      className={`text-sm font-display font-bold ${
        highlight ? 'text-cosmos-accent' : (className || 'text-cosmos-text')
      }`}
    >
      {value}
    </span>
  </div>
);

export default HUD;
