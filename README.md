# DSA Pair Programming Room

A premium, real-time collaboration platform for two developers to solve DSA problems together or enjoy entertainment content during breaks.

## ✨ Features

- **Premium Light Theme**: Glassmorphism UI with circular video feeds
- **WebRTC Video/Audio**: P2P communication with active speaker indicators
- **Coding Mode**: Synchronize DSA problem links (LeetCode, GeeksforGeeks, etc.)
- **Chill Mode**: Co-watch YouTube or streaming content together
- **Screen Sharing**: Optional screen capture for debugging
- **2-User Rooms**: Strict room limits with automatic locking

## 🚀 Quick Start (Local Development)

```bash
# Backend
cd backend
npm install
npm start

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` and open in two tabs to test.

## 🌐 Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete deployment instructions to Render (backend) and Vercel (frontend).

## 📖 How to Use

1. Open the app URL
2. Enter your name and a Room ID
3. Share the Room ID with your friend
4. Both join the same room
5. Grant camera/microphone permissions
6. Start collaborating!

## 🛠️ Tech Stack

- **Frontend**: React + Vite, Socket.IO Client, Simple-Peer (WebRTC)
- **Backend**: Node.js, Express, Socket.IO
- **Styling**: Custom CSS with Glassmorphism
- **Icons**: Lucide React

## 📝 License

MIT
