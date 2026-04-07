# 🌌 Cosmos — 2D Real-Time Virtual Interaction Environment

> Move around a shared 2D world. Come close to someone → chat opens automatically. Walk away → chat closes. Pure proximity-based interaction.

![Tech Stack](https://img.shields.io/badge/React-18-blue?logo=react)
![Tech Stack](https://img.shields.io/badge/PixiJS-7-orange?logo=javascript)
![Tech Stack](https://img.shields.io/badge/Socket.IO-4-black?logo=socket.io)
![Tech Stack](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)
![Tech Stack](https://img.shields.io/badge/MongoDB-8-green?logo=mongodb)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🗺️ **2D World** | Infinite-feel scrollable world rendered with PixiJS |
| 🏃 **Real-Time Movement** | WASD / Arrow keys, synced across all players via Socket.IO |
| 📡 **Proximity Detection** | 150px radius — enter it and chat auto-connects |
| 💬 **Auto Chat** | Chat room opens/closes based purely on physical proximity |
| 🎨 **Avatar Customization** | Choose username + color before entering |
| 📊 **Live HUD** | Online users, nearby count, ping meter |
| 🔌 **MongoDB + Fallback** | Persists messages to MongoDB; falls back to in-memory if unavailable |

---

## 🗂️ Folder Structure

```
cosmos/
├── package.json              ← root scripts (run both servers)
├── .gitignore
├── README.md
│
├── backend/
│   ├── server.js             ← Express + Socket.IO entry point
│   ├── package.json
│   ├── .env
│   ├── models/
│   │   └── Message.js        ← MongoDB schema + in-memory fallback
│   ├── sockets/
│   │   └── socketHandler.js  ← ALL socket events (join/move/chat/disconnect)
│   └── store/
│       └── userStore.js      ← In-memory user state + proximity math
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env
    └── src/
        ├── main.jsx           ← React entry
        ├── App.jsx            ← Login vs Game routing
        ├── styles/
        │   └── index.css      ← Tailwind + custom animations
        ├── socket/
        │   └── socket.js      ← Socket.IO singleton
        ├── hooks/
        │   ├── useSocket.js   ← All socket state management
        │   ├── useKeyboard.js ← WASD/arrow key tracking
        │   └── usePixiEngine.js ← PixiJS rendering engine
        └── components/
            ├── LoginScreen.jsx    ← Username + color picker
            ├── CosmosWorld.jsx    ← Main game screen
            ├── HUD.jsx            ← Stats overlay (top-left)
            ├── ProximityPanel.jsx ← Nearby users list
            ├── ChatPanel.jsx      ← Proximity chat UI
            └── ConnectionOverlay.jsx ← Loading / error screen
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** ≥ 18 ([download](https://nodejs.org))
- **MongoDB** (optional — app works without it using in-memory storage)
  - Install: `brew install mongodb-community` (Mac) or [MongoDB Atlas](https://www.mongodb.com/atlas) (free cloud)

---

### Step 1 — Clone & Install

```bash
# Clone the repo
git clone https://github.com/AnupmaJadhav13/-Cosmos-2D-Real-Time-Virtual-Interaction-Environment.git
cd cosmos

# Install ALL dependencies (root + backend + frontend)
npm install
```

---

### Step 2 — Configure Environment

**Backend** (`backend/.env`):
```env
PORT=3001
MONGO_URI=mongodb://localhost:27017/cosmos
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

**Frontend** (`frontend/.env`):
```env
VITE_SOCKET_URL=http://localhost:3001
```

> **No MongoDB?** No problem. The app detects a missing DB and uses in-memory storage automatically. Just leave `MONGO_URI` pointing to localhost — the server will warn and continue.

---

### Step 3 — Run

```bash
# Run backend + frontend simultaneously
npm run dev
```

Or run them separately:
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

---

### Step 4 — Open in Browser

```
http://localhost:5173
```

Open **multiple tabs** (or different browsers) to simulate multiple users!

---

## 🎮 How to Play

1. **Enter** your username and pick a color
2. Click **"→ Enter Cosmos"**
3. Use **WASD** or **Arrow Keys** to move your avatar
4. **Move close** to another user (within ~150px) — chat opens automatically
5. **Move away** — chat closes automatically
6. Click on a nearby avatar OR the name in the Proximity Panel to open chat

---

## 🔌 Socket Events Reference

| Event | Direction | Payload | Description |
|---|---|---|---|
| `user-join` | Client → Server | `{ username, color }` | User enters the world |
| `init-state` | Server → Client | `{ self, users[] }` | Full world state on join |
| `user-joined` | Server → All | `user` | New user broadcast |
| `user-move` | Client → Server | `{ x, y }` | Position update |
| `user-moved` | Server → Others | `{ socketId, x, y }` | Position broadcast |
| `user-left` | Server → All | `{ socketId }` | User disconnected |
| `proximity-connected` | Server → Client | `{ userId, username, roomId }` | Proximity entered |
| `proximity-disconnected` | Server → Client | `{ userId, roomId }` | Proximity exited |
| `chat-message` | Client → Server | `{ roomId, message }` | Send chat message |
| `chat-message` | Server → Room | `{ senderId, senderName, message, ... }` | Chat broadcast |

---

## 🧠 Architecture & Key Decisions

### Proximity Detection
```
Distance = √((x₁-x₂)² + (y₁-y₂)²)
If Distance < 150px → connect users into a shared Socket.IO room
If Distance ≥ 150px → remove both users from the room
```

The server recalculates proximity for a user on **every move event**, comparing them against all other users. This is O(n) per move — efficient for typical virtual world sizes (< 500 concurrent users per server).

### Chat Rooms
Each proximity pair gets a **deterministic room ID**:
```javascript
roomId = [socketIdA, socketIdB].sort().join('__')
```
Sorting ensures the same room is referenced regardless of which user queries it.

### Camera
The PixiJS world is a 3000×2000px container. The camera follows the player using **lerp (linear interpolation)** for smooth panning, clamped at world boundaries.

### Position Throttling
Movement keys are read at 60fps but position is only **emitted to the server every 50ms** (20 updates/sec) to avoid flooding the network.

---

## 🧪 Testing Features

### Test proximity detection
1. Open `http://localhost:5173` in **Tab A** — enter as "Alice"
2. Open `http://localhost:5173` in **Tab B** — enter as "Bob"
3. In Tab A, navigate toward Bob's avatar using WASD
4. ✅ When close enough: green ring appears, ProximityPanel shows "Bob", chat opens
5. Move away in Tab A
6. ✅ Chat closes automatically

### Test multiple users
- Open 3+ tabs with different usernames
- Move them into/out of range
- Each pair has an independent chat room

### Test without MongoDB
- Stop MongoDB service
- Restart backend — it logs `⚠️ Running without MongoDB (in-memory mode)`
- All features work normally; messages clear when server restarts

---

## 🚢 Deployment

### Backend (Railway / Render / Fly.io)
```bash
# Set environment variables in your platform:
PORT=3001
MONGO_URI=<your MongoDB Atlas URI>
FRONTEND_URL=https://your-frontend.vercel.app
NODE_ENV=production
```

### Frontend (Vercel / Netlify)
```bash
cd frontend
npm run build
# Deploy the `dist/` folder

# Set environment variable:
VITE_SOCKET_URL=https://your-backend.railway.app
```

---

## 🔮 Bonus Improvements (Future Roadmap)

| Feature | Complexity | Description |
|---|---|---|
| 🗺️ **Rooms/Zones** | Medium | Multiple named areas (lounge, workspace, stage) |
| 🎤 **Voice Chat** | High | WebRTC audio when in proximity |
| 🖼️ **Custom Avatars** | Low | Upload image or choose emoji avatar |
| 🏠 **Persistent Spaces** | Medium | Save world state, spawn points, named locations |
| 🔔 **Notifications** | Low | Desktop notifications when someone enters range |
| 📹 **Video Chat** | High | WebRTC video in proximity |
| 🌍 **Multiple Worlds** | Medium | Different themed worlds to choose from |
| 📱 **Mobile Controls** | Medium | Virtual joystick for touch devices |
| 🔒 **Auth + Profiles** | Medium | Persistent usernames, friends list |
| 📊 **Admin Dashboard** | Low | Monitor connected users, kick/ban |

---

## 🎬 Demo Video Script

**[0:00–0:20] Hook**
> "What if chatting online felt like bumping into someone in real life? This is Cosmos."

**[0:20–0:40] Login**
> Show the login screen, enter a username, pick a color, click Enter.

**[0:40–1:10] World Exploration**
> Move the avatar around with WASD. Show the starfield grid, the proximity ring, the HUD.

**[1:10–1:50] Proximity Magic (MAIN DEMO)**
> Open a second tab as a different user. Navigate both avatars toward each other. Show the green ring connecting, the ProximityPanel appearing, the ChatPanel opening. Send messages back and forth.

**[1:50–2:20] Walk Away**
> Move one avatar away. Show chat closing automatically. Move back — it reopens.

**[2:20–2:50] Multi-User**
> Open a third tab. Show three users in the world. Show one user connected to two others simultaneously with two chat rooms.

**[2:50–3:00] Close**
> "Built with React, PixiJS, Socket.IO, and Node.js. Proximity detection, real-time multiplayer, auto chat — all in ~1000 lines of clean code."

---

## 📄 License

MIT — free to use, modify, and distribute.

---

*Built with ❤️ — Cosmos is a demonstration of real-time proximity interaction on the web.*
