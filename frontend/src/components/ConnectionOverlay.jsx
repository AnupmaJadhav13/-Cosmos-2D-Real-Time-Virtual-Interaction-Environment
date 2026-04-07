/**
 * ConnectionOverlay Component
 * Shown while connecting to server, or on error.
 */

const ConnectionOverlay = ({ error }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center bg-cosmos-bg/90 backdrop-blur-sm">
    <div className="glass rounded-2xl p-8 max-w-sm w-full mx-4 text-center animate-fade-in">
      {error ? (
        <>
          <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </div>
          <p className="text-red-400 font-display text-sm mb-2">Connection Error</p>
          <p className="text-cosmos-muted text-xs font-body mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="
              px-6 py-2.5 rounded-xl font-display text-xs tracking-widest uppercase
              border border-cosmos-accent/40 text-cosmos-accent
              hover:bg-cosmos-accent/10 transition-all duration-200
            "
          >
            Try Again
          </button>
        </>
      ) : (
        <>
          {/* Animated connecting dots */}
          <div className="flex items-center justify-center gap-2 mb-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-3 h-3 rounded-full bg-cosmos-accent"
                style={{
                  animation: 'pulse 1.2s ease-in-out infinite',
                  animationDelay: `${i * 0.2}s`,
                }}
              />
            ))}
          </div>
          <p className="text-cosmos-text font-display text-sm mb-1 tracking-wide">
            Entering Cosmos
          </p>
          <p className="text-cosmos-muted text-xs font-body">
            Connecting to the server...
          </p>
        </>
      )}
    </div>
  </div>
);

export default ConnectionOverlay;
