# Native World WebSocket Server

This is the standalone WebSocket server for Native World multiplayer functionality.

## 🚀 Deployment Instructions

### Deploy to Render

1. **Create a new GitHub repository** for the WebSocket server:
   - Create a new repo (e.g., `native-world-websocket`)
   - Push only the contents of this `websocket-server` folder

2. **Deploy on Render**:
   - Go to [Render Dashboard](https://dashboard.render.com/)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Configure:
     - **Name**: `native-world-websocket`
     - **Region**: Choose closest to your users (Oregon is good for US West)
     - **Branch**: `main`
     - **Root Directory**: Leave blank (or `.` if you pushed just this folder)
     - **Runtime**: `Node`
     - **Build Command**: `npm install`
     - **Start Command**: `npm start`
   - Click "Create Web Service"

3. **Get your Render URL**:
   - After deployment, you'll get a URL like: `https://native-world-websocket.onrender.com`
   - Test it by visiting the URL - you should see the health check JSON

### Configure Vercel (Frontend)

1. **Add environment variable in Vercel**:
   - Go to your Vercel project settings
   - Navigate to "Environment Variables"
   - Add: `NEXT_PUBLIC_WS_URL` = `https://native-world-websocket.onrender.com`
   - Redeploy your Vercel app

## 🧪 Testing Locally

1. **Run the WebSocket server**:
```bash
cd websocket-server
npm install
npm run dev
```

2. **Update your local Next.js `.env.local`**:
```
NEXT_PUBLIC_WS_URL=http://localhost:10000
```

3. **Run Next.js app** (in the main world folder):
```bash
cd ..
npm run dev
```

## 📊 Monitoring

### Health Check
- Visit: `https://your-render-url.onrender.com/`
- Returns server status and connected users count

### Stats Endpoint
- Visit: `https://your-render-url.onrender.com/stats`
- Returns detailed information about connected users

## 🔧 Troubleshooting

### Users can't connect
1. Check Render logs for errors
2. Verify `NEXT_PUBLIC_WS_URL` is set correctly in Vercel
3. Make sure CORS origins include your domain

### WebSocket connection drops
- Render free tier may sleep after inactivity
- Consider upgrading to paid tier for always-on service

## 📝 Environment Variables

No environment variables needed for basic operation. The server uses:
- `PORT`: Set automatically by Render (default 10000)
- `NODE_ENV`: Set to 'production' on Render

## 🏗️ Architecture

- **Express**: HTTP server for health checks
- **Socket.io**: WebSocket connections for real-time multiplayer
- **CORS**: Configured for play.native.fun and Vercel previews
- **In-memory storage**: User data (consider Redis for production scale)