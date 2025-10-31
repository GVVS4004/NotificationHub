const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Socket.IO setup with CORS
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));

// Track connected clients
let connectedClients = 0;

// Socket.IO connection handling
io.on('connection', (socket) => {
  connectedClients++;
  console.log(`✅ Client connected: ${socket.id} (Total clients: ${connectedClients})`);

  // Handle client disconnect
  socket.on('disconnect', () => {
    connectedClients--;
    console.log(`❌ Client disconnected: ${socket.id} (Total clients: ${connectedClients})`);
  });

  // Optional: Handle custom events from clients
  socket.on('sendMessage', (data) => {
    console.log('📨 Message from client:', data);
    // Echo back or broadcast
    io.emit('ReceiveNotification', {
      type: 'custom',
      message: data.message || 'Custom message',
      severity: 'info',
      timestamp: new Date().toISOString()
    });
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    connectedClients: connectedClients,
    timestamp: new Date().toISOString()
  });
});

// Webhook endpoint - receives events and publishes to clients
app.post('/api/webhook/notification', (req, res) => {
  try {
    const {
      type,
      message,
      severity,
      employeeId,
      repairOrderNumber,
      vehicleRegistration,
      ...additionalData
    } = req.body;

    // Validate required fields
    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Create notification object
    const notification = {
      type: type || 'notification',
      message,
      severity: severity || 'info',
      employeeId,
      repairOrderNumber,
      vehicleRegistration,
      timestamp: new Date().toISOString(),
      ...additionalData // Include any additional fields
    };

    // Log incoming webhook
    console.log('📬 Webhook received:', notification);

    // Broadcast to all connected clients
    io.emit('ReceiveNotification', notification);

    // Send success response
    res.json({
      success: true,
      clientsNotified: connectedClients,
      notification
    });

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Test endpoint - manually trigger a notification
app.post('/api/test/notification', (req, res) => {
  try {
    const notification = {
      type: 'test',
      message: req.body.message || 'Test notification from backend',
      severity: req.body.severity || 'info',
      timestamp: new Date().toISOString()
    };

    console.log('🧪 Test notification sent:', notification);
    io.emit('ReceiveNotification', notification);

    res.json({
      success: true,
      clientsNotified: connectedClients,
      notification
    });
  } catch (error) {
    console.error('❌ Error sending test notification:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found'
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log('🚀 Server started successfully');
  console.log(`📡 Server listening on port ${PORT}`);
  console.log(`🌐 Webhook endpoint: http://localhost:${PORT}/api/webhook/notification`);
  console.log(`🧪 Test endpoint: http://localhost:${PORT}/api/test/notification`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 Socket.IO ready for connections`);
});
