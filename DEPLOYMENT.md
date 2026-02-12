# DSA Pair Programming Room - Deployment Guide

## 🚀 Backend Deployment (Render)

1. **Create a Render account** at https://render.com
2. **Create a new Web Service**
   - Connect your GitHub repository (or upload code)
   - Select `backend` as the root directory
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node
3. **Set Environment Variable**
   - Add `FRONTEND_URL` = `https://your-vercel-app.vercel.app` (you'll get this after frontend deployment)
4. **Deploy** and copy the backend URL (e.g., `https://dsa-pair-room.onrender.com`)

## 🌐 Frontend Deployment (Vercel)

1. **Create a Vercel account** at https://vercel.com
2. **Import your project**
   - Connect GitHub or upload code
   - Framework Preset: Vite
   - Root Directory: `frontend`
3. **Set Environment Variable**
   - Add `VITE_BACKEND_URL` = `https://your-backend.onrender.com` (from step 1)
4. **Deploy** and copy the frontend URL (e.g., `https://dsa-pair-room.vercel.app`)

## 🔄 Update Backend CORS

After getting your Vercel URL, go back to Render and update the `FRONTEND_URL` environment variable with your actual Vercel URL, then redeploy.

## ✅ Testing

1. Open your Vercel URL in two different browsers or devices
2. Both users enter the same Room ID
3. Grant camera/microphone permissions
4. You should see each other's video feeds!

## 📝 Share with Friends

Send your friend:
- **App URL**: `https://your-app.vercel.app`
- **Room ID**: Any shared room name (e.g., "study-session-1")

Both of you enter the same Room ID and you'll be connected!

## ⚠️ Important Notes

- Render free tier sleeps after 15 minutes of inactivity (first connection may take 30-60 seconds)
- Both services are 100% free forever for personal projects
- HTTPS is automatically provided by both platforms
- WebRTC uses P2P, so video/audio doesn't go through servers
