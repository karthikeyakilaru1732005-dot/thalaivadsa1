const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// In-memory room management
const rooms = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', ({ roomId, userName }) => {
    const room = rooms.get(roomId) || { users: [] };

    if (room.users.length >= 2) {
      socket.emit('error', 'Room is full');
      return;
    }

    room.users.push({ id: socket.id, name: userName });
    rooms.set(roomId, room);

    socket.join(roomId);
    console.log(`User ${userName} (${socket.id}) joined room ${roomId}`);

    // Notify others in the room
    socket.to(roomId).emit('user-joined', { id: socket.id, name: userName });

    // Send existing users to the new user
    const otherUser = room.users.find(u => u.id !== socket.id);
    if (otherUser) {
      socket.emit('existing-user', otherUser);
    }
  });

  // WebRTC Signaling
  socket.on('offer', ({ target, sdp }) => {
    socket.to(target).emit('offer', { from: socket.id, sdp });
  });

  socket.on('answer', ({ target, sdp }) => {
    socket.to(target).emit('answer', { from: socket.id, sdp });
  });

  socket.on('ice-candidate', ({ target, candidate }) => {
    socket.to(target).emit('ice-candidate', { from: socket.id, candidate });
  });

  // Problem Sync
  socket.on('sync-problem', ({ roomId, url }) => {
    socket.to(roomId).emit('problem-synced', { url });
  });

  // Chill Mode Sync
  socket.on('sync-chill', ({ roomId, url }) => {
    socket.to(roomId).emit('chill-synced', { url });
  });

  // Mode Switch
  socket.on('switch-mode', ({ roomId, mode }) => {
    socket.to(roomId).emit('mode-switched', { mode });
  });

  // Controls sync (e.g., mic/video state if needed for UI)
  socket.on('toggle-media', ({ roomId, type, state }) => {
    socket.to(roomId).emit('media-toggled', { from: socket.id, type, state });
  });

  socket.on('disconnecting', () => {
    for (const roomId of socket.rooms) {
      if (rooms.has(roomId)) {
        const room = rooms.get(roomId);
        room.users = room.users.filter(u => u.id !== socket.id);
        if (room.users.length === 0) {
          rooms.delete(roomId);
        } else {
          socket.to(roomId).emit('user-left', socket.id);
        }
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
