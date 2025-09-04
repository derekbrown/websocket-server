// Standalone WebSocket server for Render deployment
const { Server } = require('socket.io');
const express = require('express');
const cors = require('cors');
const http = require('http');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// In-memory store for connected users
const connectedUsers = new Map();

// Constants
const WORLD_NAME = 'Lovelace';
const MAX_USERS_PER_WORLD = 100;

const WS_EVENTS = {
  JOIN_WORLD: 'join_world',
  LEAVE_WORLD: 'leave_world',
  UPDATE_POSITION: 'update_position',
  SEND_CHAT: 'send_chat',
  START_TYPING: 'start_typing',
  STOP_TYPING: 'stop_typing',
  UPDATE_PROFILE: 'update_profile',
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  POSITION_UPDATE: 'position_update',
  CHAT_MESSAGE: 'chat_message',
  USER_TYPING: 'user_typing',
  WORLD_STATE: 'world_state',
  ERROR: 'error',
};

function generateRandomName() {
  const adjectives = ['Cosmic', 'Quantum', 'Ethereal', 'Mystic', 'Cyber', 'Neon', 'Digital',
    'Stellar', 'Lunar', 'Solar', 'Nebula', 'Crystal', 'Plasma', 'Photon'];
  const nouns = ['Explorer', 'Wanderer', 'Voyager', 'Pioneer', 'Seeker', 'Drifter',
    'Navigator', 'Pathfinder', 'Architect', 'Guardian', 'Sage', 'Oracle'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  return `${adj} ${noun}`;
}

// Initialize Socket.io with CORS for production
const io = new Server(server, {
  cors: {
    origin: [
      'https://play.native.fun',
      'https://*.vercel.app', // Allow Vercel preview deployments
      'http://localhost:3000',
      'http://localhost:3001'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);
  
  // Handle user joining the world
  socket.on(WS_EVENTS.JOIN_WORLD, async (data) => {
    console.log('Join world request:', data);
    
    // Check if world is full
    if (connectedUsers.size >= MAX_USERS_PER_WORLD) {
      socket.emit(WS_EVENTS.ERROR, { message: 'World is full. Please try again later.' });
      return;
    }
    
    // Create user data
    const userData = {
      socketId: socket.id,
      walletAddress: data.walletAddress,
      displayName: data.displayName || generateRandomName(),
      position: { 
        x: 400 + Math.random() * 400,
        y: 300 + Math.random() * 200 
      },
      bartleProfile: data.bartleProfile || {
        friend: 25,
        achiever: 25,
        explorer: 25,
        competitor: 25
      },
      visualSettings: data.visualSettings || {
        theme: 'clean',
        glowEnabled: false,
        particlesEnabled: false
      },
      isTyping: false,
      lastActivity: Date.now(),
    };
    
    // Store user
    connectedUsers.set(socket.id, userData);
    
    // Join the world room
    socket.join(WORLD_NAME);
    
    // Send current world state to the new user
    const worldState = Array.from(connectedUsers.values()).filter(u => u.socketId !== socket.id);
    socket.emit(WS_EVENTS.WORLD_STATE, {
      users: worldState,
      worldName: WORLD_NAME,
    });
    
    // Notify others that a new user joined
    socket.to(WORLD_NAME).emit(WS_EVENTS.USER_JOINED, userData);
    
    console.log(`User ${userData.displayName} joined. Total users: ${connectedUsers.size}`);
  });
  
  // Handle position updates
  socket.on(WS_EVENTS.UPDATE_POSITION, (position) => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      user.position = position;
      user.lastActivity = Date.now();
      socket.to(WORLD_NAME).emit(WS_EVENTS.POSITION_UPDATE, {
        socketId: socket.id,
        position,
      });
    }
  });
  
  // Handle chat messages
  socket.on(WS_EVENTS.SEND_CHAT, (data) => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      const chatData = {
        socketId: socket.id,
        walletAddress: user.walletAddress,
        displayName: user.displayName,
        message: data.message,
        timestamp: Date.now(),
      };
      
      // Send to all users including sender
      io.to(WORLD_NAME).emit(WS_EVENTS.CHAT_MESSAGE, chatData);
      
      console.log(`Chat from ${user.displayName}: ${data.message}`);
    }
  });
  
  // Handle typing indicators
  socket.on(WS_EVENTS.START_TYPING, () => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      user.isTyping = true;
      socket.to(WORLD_NAME).emit(WS_EVENTS.USER_TYPING, {
        socketId: socket.id,
        isTyping: true,
      });
    }
  });
  
  socket.on(WS_EVENTS.STOP_TYPING, () => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      user.isTyping = false;
      socket.to(WORLD_NAME).emit(WS_EVENTS.USER_TYPING, {
        socketId: socket.id,
        isTyping: false,
      });
    }
  });
  
  // Handle profile updates
  socket.on(WS_EVENTS.UPDATE_PROFILE, (data) => {
    const user = connectedUsers.get(socket.id);
    if (!user) return;
    
    // Update user data
    if (data.displayName) user.displayName = data.displayName;
    if (data.bartleProfile) user.bartleProfile = data.bartleProfile;
    if (data.visualSettings) user.visualSettings = data.visualSettings;
    user.lastActivity = Date.now();
    
    // Notify all users
    io.to(WORLD_NAME).emit(WS_EVENTS.UPDATE_PROFILE, {
      socketId: socket.id,
      displayName: user.displayName,
      bartleProfile: user.bartleProfile,
      visualSettings: user.visualSettings,
    });
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    const user = connectedUsers.get(socket.id);
    if (user) {
      connectedUsers.delete(socket.id);
      socket.to(WORLD_NAME).emit(WS_EVENTS.USER_LEFT, { socketId: socket.id });
      console.log(`User ${user.displayName} disconnected. Total users: ${connectedUsers.size}`);
    }
  });
});

// Health check endpoint for Render
app.get('/', (req, res) => {
  res.json({ 
    status: 'healthy',
    service: 'Native World WebSocket Server',
    connectedUsers: connectedUsers.size,
    worldName: WORLD_NAME,
    timestamp: new Date().toISOString()
  });
});

// Stats endpoint
app.get('/stats', (req, res) => {
  res.json({
    connectedUsers: connectedUsers.size,
    maxUsers: MAX_USERS_PER_WORLD,
    worldName: WORLD_NAME,
    users: Array.from(connectedUsers.values()).map(user => ({
      displayName: user.displayName,
      position: user.position,
      isTyping: user.isTyping
    }))
  });
});

// Start server
const PORT = process.env.PORT || 10000; // Render uses port 10000 by default
const HOST = '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`WebSocket server running on http://${HOST}:${PORT}`);
  console.log('Environment:', process.env.NODE_ENV || 'development');
  console.log('Waiting for connections...');
});