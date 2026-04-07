/**
 * ProximityPanel Component
 * Shows a list of all users currently in proximity range.
 * Click a user to open chat with them.
 */

const ProximityPanel = ({ proximityConnections, activeChat, onOpenChat }) => {
  const connections = Object.entries(proximityConnections);
  if (connections.length === 0) return null;

  return (
    <div className="absolute bottom-14 left-4 z-20 animate-slide-up">
      <div className="glass rounded-xl p-3 min-w-[180px] max-w-[220px]">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-1.5 h-1.5 rounded-full bg-cosmos-accent animate-pulse" />
          <span className="text-cosmos-muted text-[10px] font-display uppercase tracking-widest">
            Nearby
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {connections.map(([socketId, { username, color }]) => {
            const isActive = activeChat?.partnerId === socketId;
            return (
              <button
                key={socketId}
                onClick={() => onOpenChat(socketId)}
                className={`
                  flex items-center gap-2.5 w-full px-2.5 py-2 rounded-lg
                  transition-all duration-200 text-left group
                  ${isActive
                    ? 'bg-cosmos-accent/15 border border-cosmos-accent/30'
                    : 'hover:bg-cosmos-surface border border-transparent hover:border-cosmos-border'
                  }
                `}
              >
                {/* Avatar dot */}
                <div className="relative flex-shrink-0">
                  <div
                    className="w-7 h-7 rounded-full border flex items-center justify-center"
                    style={{ borderColor: color, backgroundColor: color + '22' }}
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  </div>
                  {/* Active indicator */}
                  <div className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cosmos-accent border border-cosmos-bg" />
                </div>

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <div className="text-cosmos-text text-xs font-body font-medium truncate">
                    {username}
                  </div>
                  <div className="text-cosmos-muted text-[10px] font-body">
                    {isActive ? '💬 chatting' : 'click to chat'}
                  </div>
                </div>

                {/* Chat icon */}
                {!isActive && (
                  <svg
                    className="w-3.5 h-3.5 text-cosmos-muted group-hover:text-cosmos-accent transition-colors flex-shrink-0"
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ProximityPanel;
