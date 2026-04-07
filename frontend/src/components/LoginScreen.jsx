/**
 * LoginScreen Component
 * Lets the user choose a username and color before entering Cosmos.
 */

import { useState } from 'react';

// Predefined avatar colors
const AVATAR_COLORS = [
  { hex: '#00ff88', label: 'Emerald' },
  { hex: '#0088ff', label: 'Sapphire' },
  { hex: '#ff6b6b', label: 'Coral' },
  { hex: '#ffd93d', label: 'Solar' },
  { hex: '#c77dff', label: 'Violet' },
  { hex: '#ff9a3c', label: 'Amber' },
  { hex: '#00d4ff', label: 'Cyan' },
  { hex: '#ff4daf', label: 'Pink' },
];

const LoginScreen = ({ onJoin, error }) => {
  const [username, setUsername] = useState('');
  const [selectedColor, setSelectedColor] = useState(AVATAR_COLORS[0].hex);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    setIsLoading(true);
    onJoin(username.trim(), selectedColor);
  };

  return (
    <div className="w-full h-full flex items-center justify-center bg-cosmos-bg relative overflow-hidden">
      {/* Starfield background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(80)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: Math.random() * 2 + 1 + 'px',
              height: Math.random() * 2 + 1 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
              opacity: Math.random() * 0.6 + 0.1,
              animation: `pulse ${Math.random() * 3 + 2}s ease-in-out infinite`,
              animationDelay: Math.random() * 3 + 's',
            }}
          />
        ))}
      </div>

      {/* Glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-cosmos-accent opacity-5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-cosmos-accent2 opacity-5 blur-3xl pointer-events-none" />

      {/* Login Card */}
      <div className="glass rounded-2xl p-10 w-full max-w-md mx-4 animate-fade-in glow-green relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-cosmos-accent animate-pulse" />
            <div className="w-2 h-2 rounded-full bg-cosmos-accent2 animate-pulse" style={{ animationDelay: '0.3s' }} />
            <div className="w-2 h-2 rounded-full bg-cosmos-accent animate-pulse" style={{ animationDelay: '0.6s' }} />
          </div>
          <h1 className="font-display text-4xl font-bold text-gradient mb-2">
            COSMOS
          </h1>
          <p className="text-cosmos-muted text-sm font-body">
            A 2D virtual world where proximity connects people
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-900/30 border border-red-500/30 text-red-400 text-sm font-body">
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Username input */}
          <div>
            <label className="block text-cosmos-text text-xs font-display tracking-widest uppercase mb-2">
              Your Name
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username..."
              maxLength={20}
              autoFocus
              className="
                w-full px-4 py-3 rounded-xl font-body text-cosmos-text
                bg-cosmos-bg border border-cosmos-border
                focus:outline-none focus:border-cosmos-accent focus:ring-1 focus:ring-cosmos-accent/30
                placeholder:text-cosmos-muted transition-all duration-200
              "
            />
          </div>

          {/* Color picker */}
          <div>
            <label className="block text-cosmos-text text-xs font-display tracking-widest uppercase mb-3">
              Avatar Color
            </label>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_COLORS.map(({ hex, label }) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setSelectedColor(hex)}
                  title={label}
                  className={`
                    relative h-12 rounded-xl border-2 transition-all duration-200
                    ${selectedColor === hex
                      ? 'border-white scale-105'
                      : 'border-transparent hover:scale-105'
                    }
                  `}
                  style={{ backgroundColor: hex + '33', borderColor: selectedColor === hex ? hex : 'transparent' }}
                >
                  <div
                    className="absolute inset-0 rounded-xl opacity-30"
                    style={{ backgroundColor: hex }}
                  />
                  <div
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <div
                      className="w-5 h-5 rounded-full border-2 border-white/60"
                      style={{ backgroundColor: hex }}
                    />
                  </div>
                  {selectedColor === hex && (
                    <div className="absolute top-1 right-1 w-2 h-2 rounded-full bg-white" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-cosmos-bg/50 border border-cosmos-border">
            <div
              className="w-10 h-10 rounded-full border-2 flex items-center justify-center flex-shrink-0"
              style={{ borderColor: selectedColor, backgroundColor: selectedColor + '22' }}
            >
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedColor }} />
            </div>
            <div>
              <div className="text-cosmos-text font-body text-sm font-medium">
                {username || 'Your name here'}
              </div>
              <div className="text-cosmos-muted text-xs font-body">
                Ready to explore
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!username.trim() || isLoading}
            className="
              w-full py-3.5 rounded-xl font-display text-sm tracking-widest uppercase
              bg-cosmos-accent/10 border border-cosmos-accent/40 text-cosmos-accent
              hover:bg-cosmos-accent/20 hover:border-cosmos-accent hover:glow-green
              disabled:opacity-40 disabled:cursor-not-allowed
              transition-all duration-200 active:scale-98
            "
          >
            {isLoading ? 'Entering cosmos...' : '→ Enter Cosmos'}
          </button>
        </form>

        {/* Controls hint */}
        <div className="mt-6 pt-6 border-t border-cosmos-border">
          <p className="text-cosmos-muted text-xs font-body text-center">
            Use <span className="text-cosmos-accent font-display">WASD</span> or{' '}
            <span className="text-cosmos-accent font-display">Arrow Keys</span> to move
            · Approach others to chat
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
