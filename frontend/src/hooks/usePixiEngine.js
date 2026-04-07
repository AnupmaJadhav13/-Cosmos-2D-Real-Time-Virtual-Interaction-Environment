/**
 * CosmosEngine – PixiJS Renderer
 * Handles the entire 2D world: grid, avatars, movement, proximity rings.
 *
 * Architecture:
 * - PixiJS Application manages the canvas
 * - Each user has a PIXI.Container with their avatar graphics
 * - A ticker loop handles smooth movement (60fps)
 * - Position updates are throttled before sending to the server
 */

import * as PIXI from 'pixi.js';
import { useEffect, useRef, useCallback } from 'react';
import { useKeyboard } from './useKeyboard';

// ── Constants ──────────────────────────────────────────────────────────────
const AVATAR_RADIUS = 22;
const PROXIMITY_RADIUS = 150;
const MOVE_SPEED = 3.5;
const WORLD_WIDTH = 3000;
const WORLD_HEIGHT = 2000;
const EMIT_THROTTLE_MS = 50; // send position max 20 times/sec

/**
 * Draw the background grid for the world
 */
const drawGrid = (container) => {
  const grid = new PIXI.Graphics();
  const gridSize = 60;
  const cols = Math.ceil(WORLD_WIDTH / gridSize) + 1;
  const rows = Math.ceil(WORLD_HEIGHT / gridSize) + 1;

  grid.lineStyle(1, 0x1a2744, 0.5);

  for (let x = 0; x <= cols; x++) {
    grid.moveTo(x * gridSize, 0);
    grid.lineTo(x * gridSize, WORLD_HEIGHT);
  }
  for (let y = 0; y <= rows; y++) {
    grid.moveTo(0, y * gridSize);
    grid.lineTo(WORLD_WIDTH, y * gridSize);
  }

  // World border
  grid.lineStyle(2, 0x00ff88, 0.3);
  grid.drawRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  container.addChild(grid);
  return grid;
};

/**
 * Create a user avatar container with all sub-elements
 */
const createAvatarContainer = (user, isSelf) => {
  const container = new PIXI.Container();
  container.x = user.x;
  container.y = user.y;

  // ── Proximity ring (only for self) ────────────────────────────────────────
  if (isSelf) {
    const ring = new PIXI.Graphics();
    ring.lineStyle(1.5, 0x00ff88, 0.2);
    ring.drawCircle(0, 0, PROXIMITY_RADIUS);
    ring.name = 'proximityRing';
    container.addChild(ring);

    // Animated outer ring
    const outerRing = new PIXI.Graphics();
    outerRing.lineStyle(1, 0x00ff88, 0.1);
    outerRing.drawCircle(0, 0, PROXIMITY_RADIUS);
    outerRing.name = 'outerRing';
    container.addChild(outerRing);
  }

  // ── Connection ring (shows when connected) ────────────────────────────────
  const connectionRing = new PIXI.Graphics();
  connectionRing.lineStyle(2, 0x00ff88, 0);
  connectionRing.drawCircle(0, 0, AVATAR_RADIUS + 8);
  connectionRing.name = 'connectionRing';
  container.addChild(connectionRing);

  // ── Shadow ────────────────────────────────────────────────────────────────
  const shadow = new PIXI.Graphics();
  const color = parseInt(user.color?.replace('#', '') || '00ff88', 16);
  shadow.beginFill(color, 0.12);
  shadow.drawCircle(3, 5, AVATAR_RADIUS + 4);
  shadow.endFill();
  container.addChild(shadow);

  // ── Main avatar circle ────────────────────────────────────────────────────
  const circle = new PIXI.Graphics();
  circle.lineStyle(2.5, isSelf ? 0x00ff88 : color, 1);
  circle.beginFill(isSelf ? 0x00ff88 : color, isSelf ? 0.25 : 0.2);
  circle.drawCircle(0, 0, AVATAR_RADIUS);
  circle.endFill();
  circle.name = 'circle';
  container.addChild(circle);

  // ── Inner dot ─────────────────────────────────────────────────────────────
  const dot = new PIXI.Graphics();
  dot.beginFill(isSelf ? 0x00ff88 : color, 1);
  dot.drawCircle(0, 0, isSelf ? 6 : 5);
  dot.endFill();
  container.addChild(dot);

  // ── Username label ────────────────────────────────────────────────────────
  const label = new PIXI.Text(
    isSelf ? `${user.username} (you)` : user.username,
    new PIXI.TextStyle({
      fontFamily: 'Space Mono, monospace',
      fontSize: isSelf ? 11 : 10,
      fill: isSelf ? '#00ff88' : user.color || '#c8d8f0',
      align: 'center',
      dropShadow: true,
      dropShadowColor: '#000000',
      dropShadowBlur: 4,
      dropShadowDistance: 1,
    })
  );
  label.anchor.set(0.5, 0);
  label.y = AVATAR_RADIUS + 6;
  label.name = 'label';
  container.addChild(label);

  return container;
};

/**
 * Draw a connection line between two positions
 */
const drawConnectionLine = (graphics, x1, y1, x2, y2, alpha = 0.4) => {
  graphics.lineStyle(1.5, 0x00ff88, alpha);
  graphics.moveTo(x1, y1);
  graphics.lineTo(x2, y2);
};

/**
 * Main PixiJS hook
 * @param {Object} options
 * @param {Object} options.selfUser - current user data
 * @param {Object} options.users - all users map
 * @param {Object} options.proximityConnections - active proximity connections
 * @param {Function} options.emitMove - callback to send position to server
 * @param {Function} options.onAvatarClick - callback when another avatar is clicked
 */
export const usePixiEngine = ({
  containerRef,
  selfUser,
  users,
  proximityConnections,
  emitMove,
  onAvatarClick,
}) => {
  const appRef = useRef(null);
  const worldRef = useRef(null);       // world container (scrollable)
  const avatarsRef = useRef({});       // socketId → PIXI.Container
  const connectionLinesRef = useRef(null); // PIXI.Graphics for lines
  const selfPosRef = useRef({ x: 0, y: 0 });  // live position (not state)
  const lastEmitRef = useRef(0);
  const keysRef = useKeyboard();

  // ── Initialize PixiJS App ──────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new PIXI.Application({
      width: containerRef.current.offsetWidth,
      height: containerRef.current.offsetHeight,
      backgroundColor: 0x070b14,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    containerRef.current.appendChild(app.view);
    appRef.current = app;

    // World container (all game objects live here, we pan this)
    const world = new PIXI.Container();
    app.stage.addChild(world);
    worldRef.current = world;

    // Background grid
    drawGrid(world);

    // Connection lines layer (drawn below avatars)
    const connectionLines = new PIXI.Graphics();
    world.addChild(connectionLines);
    connectionLinesRef.current = connectionLines;

    // Handle window resize
    const onResize = () => {
      if (!containerRef.current || !app.renderer) return;
      app.renderer.resize(
        containerRef.current.offsetWidth,
        containerRef.current.offsetHeight
      );
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      app.destroy(true, { children: true });
      appRef.current = null;
      worldRef.current = null;
      avatarsRef.current = {};
    };
  }, [containerRef]);

  // ── Game Loop (movement + camera) ─────────────────────────────────────────
  useEffect(() => {
    const app = appRef.current;
    if (!app || !selfUser) return;

    const ticker = (delta) => {
      const keys = keysRef.current;
      let dx = 0;
      let dy = 0;

      if (keys.has('arrowup')    || keys.has('w')) dy -= MOVE_SPEED * delta;
      if (keys.has('arrowdown')  || keys.has('s')) dy += MOVE_SPEED * delta;
      if (keys.has('arrowleft')  || keys.has('a')) dx -= MOVE_SPEED * delta;
      if (keys.has('arrowright') || keys.has('d')) dx += MOVE_SPEED * delta;

      // Diagonal normalization
      if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
      }

      if (dx !== 0 || dy !== 0) {
        // Clamp to world bounds
        const newX = Math.max(AVATAR_RADIUS, Math.min(WORLD_WIDTH - AVATAR_RADIUS, selfPosRef.current.x + dx));
        const newY = Math.max(AVATAR_RADIUS, Math.min(WORLD_HEIGHT - AVATAR_RADIUS, selfPosRef.current.y + dy));
        selfPosRef.current = { x: newX, y: newY };

        // Update self avatar visually
        const selfAvatar = avatarsRef.current[selfUser.socketId];
        if (selfAvatar) {
          selfAvatar.x = newX;
          selfAvatar.y = newY;
        }

        // Throttle network emits
        const now = Date.now();
        if (now - lastEmitRef.current > EMIT_THROTTLE_MS) {
          lastEmitRef.current = now;
          emitMove(newX, newY);
        }

        // Camera follow
        cameraPan(app, newX, newY);
      }
    };

    app.ticker.add(ticker);
    return () => app.ticker.remove(ticker);
  }, [selfUser, emitMove, keysRef]);

  // ── Camera Pan ─────────────────────────────────────────────────────────────
  const cameraPan = (app, targetX, targetY) => {
    const world = worldRef.current;
    if (!world) return;

    const screenW = app.renderer.width;
    const screenH = app.renderer.height;

    // Smoothly center camera on player
    const desiredX = screenW / 2 - targetX;
    const desiredY = screenH / 2 - targetY;

    // Clamp so we don't show outside world
    const clampedX = Math.min(0, Math.max(screenW - WORLD_WIDTH, desiredX));
    const clampedY = Math.min(0, Math.max(screenH - WORLD_HEIGHT, desiredY));

    // Lerp for smooth camera
    world.x += (clampedX - world.x) * 0.1;
    world.y += (clampedY - world.y) * 0.1;
  };

  // ── Sync Users → PixiJS Avatars ───────────────────────────────────────────
  useEffect(() => {
    const world = worldRef.current;
    if (!world || !selfUser) return;

    const existing = new Set(Object.keys(avatarsRef.current));

    Object.values(users).forEach((user) => {
      const isSelf = user.socketId === selfUser.socketId;

      if (!avatarsRef.current[user.socketId]) {
        // New user: create avatar
        const avatar = createAvatarContainer(user, isSelf);
        world.addChild(avatar);
        avatarsRef.current[user.socketId] = avatar;

        // Initialize self position ref
        if (isSelf) {
          selfPosRef.current = { x: user.x, y: user.y };
          // Initial camera position
          if (appRef.current) {
            const app = appRef.current;
            world.x = app.renderer.width / 2 - user.x;
            world.y = app.renderer.height / 2 - user.y;
          }
        }

        // Make other avatars clickable
        if (!isSelf) {
          avatar.interactive = true;
          avatar.cursor = 'pointer';
          avatar.on('pointerdown', () => {
            onAvatarClick && onAvatarClick(user.socketId);
          });
        }
      } else {
        // Existing user: update position (smoothly for others)
        const avatar = avatarsRef.current[user.socketId];
        if (!isSelf) {
          // Lerp other users' positions for smoothness
          avatar.x += (user.x - avatar.x) * 0.15;
          avatar.y += (user.y - avatar.y) * 0.15;
        }
      }

      existing.delete(user.socketId);
    });

    // Remove avatars for disconnected users
    existing.forEach((socketId) => {
      const avatar = avatarsRef.current[socketId];
      if (avatar) {
        world.removeChild(avatar);
        avatar.destroy({ children: true });
        delete avatarsRef.current[socketId];
      }
    });
  }, [users, selfUser, onAvatarClick]);

  // ── Sync positions for other users in ticker ──────────────────────────────
  // We update other users via lerp in the main ticker
  useEffect(() => {
    const app = appRef.current;
    if (!app || !selfUser) return;

    const ticker = () => {
      Object.values(users).forEach((user) => {
        if (user.socketId === selfUser.socketId) return;
        const avatar = avatarsRef.current[user.socketId];
        if (!avatar) return;
        avatar.x += (user.x - avatar.x) * 0.12;
        avatar.y += (user.y - avatar.y) * 0.12;
      });
    };

    app.ticker.add(ticker);
    return () => app.ticker.remove(ticker);
  }, [users, selfUser]);

  // ── Proximity Connection Visuals ──────────────────────────────────────────
  useEffect(() => {
    const lines = connectionLinesRef.current;
    if (!lines || !selfUser) return;

    const connectedIds = Object.keys(proximityConnections);

    // Update connection rings on avatars
    Object.entries(avatarsRef.current).forEach(([socketId, avatar]) => {
      const ring = avatar.getChildByName('connectionRing');
      if (!ring) return;

      const isConnected = connectedIds.includes(socketId);
      ring.clear();
      if (isConnected) {
        ring.lineStyle(2, 0x00ff88, 0.7);
        ring.drawCircle(0, 0, AVATAR_RADIUS + 8);
      }
    });

    // Redraw connection lines
    const drawLines = () => {
      lines.clear();
      if (connectedIds.length === 0) return;

      const selfAvatar = avatarsRef.current[selfUser.socketId];
      if (!selfAvatar) return;

      connectedIds.forEach((otherId) => {
        const otherAvatar = avatarsRef.current[otherId];
        if (!otherAvatar) return;

        drawConnectionLine(
          lines,
          selfAvatar.x, selfAvatar.y,
          otherAvatar.x, otherAvatar.y,
          0.35
        );
      });
    };

    // Redraw on each frame
    const app = appRef.current;
    if (app) {
      app.ticker.addOnce(drawLines);
    }
  }, [proximityConnections, selfUser]);

  // Continuous connection line redraw
  useEffect(() => {
    const app = appRef.current;
    if (!app || !selfUser) return;

    const ticker = () => {
      const lines = connectionLinesRef.current;
      const connectedIds = Object.keys(proximityConnections);
      if (!lines) return;

      lines.clear();
      if (connectedIds.length === 0) return;

      const selfAvatar = avatarsRef.current[selfUser.socketId];
      if (!selfAvatar) return;

      connectedIds.forEach((otherId) => {
        const otherAvatar = avatarsRef.current[otherId];
        if (!otherAvatar) return;
        drawConnectionLine(lines, selfAvatar.x, selfAvatar.y, otherAvatar.x, otherAvatar.y, 0.3);
      });
    };

    app.ticker.add(ticker);
    return () => app.ticker.remove(ticker);
  }, [selfUser, proximityConnections]);
};
