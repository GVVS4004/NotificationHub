# Notification Hub Backend

Express backend service that receives webhook POST requests and pushes real-time notifications to frontend clients via Socket.IO.

## Features

- **Webhook Endpoint**: Receives POST requests from external webhook providers
- **Socket.IO Integration**: Real-time bidirectional communication with frontend
- **CORS Support**: Configured for frontend communication
- **Health Check**: Monitor server status and connected clients
- **Test Endpoint**: Manually trigger notifications for testing

## Architecture

```
Webhook Provider → Backend Server → Socket.IO → Frontend Client
                  (POST request)   (Real-time)  (Displays notification)
```

## Installation

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and update values:
```env
PORT=5000
FRONTEND_URL=http://localhost:3000
```

3. Start the server:
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

## API Endpoints

### 1. Health Check
Check server status and connected clients.

```http
GET http://localhost:5000/health
```

**Response:**
```json
{
  "status": "healthy",
  "connectedClients": 2,
  "timestamp": "2025-10-31T10:30:00.000Z"
}
```

### 2. Webhook Endpoint
Receive events and broadcast to all connected clients.

```http
POST http://localhost:5000/api/webhook/notification
Content-Type: application/json

{
  "type": "clock-on",
  "message": "Clocked on to repair order RO-12345",
  "severity": "success",
  "employeeId": "EMP123",
  "repairOrderNumber": "RO-12345",
  "vehicleRegistration": "ABC123"
}
```

**Response:**
```json
{
  "success": true,
  "clientsNotified": 2,
  "notification": {
    "type": "clock-on",
    "message": "Clocked on to repair order RO-12345",
    "severity": "success",
    "employeeId": "EMP123",
    "repairOrderNumber": "RO-12345",
    "vehicleRegistration": "ABC123",
    "timestamp": "2025-10-31T10:30:00.000Z"
  }
}
```

**Payload Fields:**
- `message` (required): Notification message
- `type` (optional): Notification type (default: "notification")
- `severity` (optional): info | success | warning | error (default: "info")
- `employeeId` (optional): Employee identifier
- `repairOrderNumber` (optional): Repair order number
- `vehicleRegistration` (optional): Vehicle registration
- Any additional fields will be included in the notification

### 3. Test Endpoint
Manually trigger a test notification.

```http
POST http://localhost:5000/api/test/notification
Content-Type: application/json

{
  "message": "This is a test notification",
  "severity": "info"
}
```

## Testing with cURL

### Send a notification:
```bash
curl -X POST http://localhost:5000/api/webhook/notification \
  -H "Content-Type: application/json" \
  -d '{
    "type": "clock-on",
    "message": "Clocked on to repair order RO-12345",
    "severity": "success",
    "repairOrderNumber": "RO-12345"
  }'
```

### Send a test notification:
```bash
curl -X POST http://localhost:5000/api/test/notification \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Test notification",
    "severity": "info"
  }'
```

### Check server health:
```bash
curl http://localhost:5000/health
```

## Frontend Integration

### Socket.IO Client Connection

```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:5000', {
  withCredentials: true
});

socket.on('connect', () => {
  console.log('Connected to notification server');
});

socket.on('ReceiveNotification', (notification) => {
  console.log('Received notification:', notification);
  // Handle notification in your UI
});

socket.on('disconnect', () => {
  console.log('Disconnected from notification server');
});
```

### Expected Notification Format

```javascript
{
  type: "clock-on",
  message: "Clocked on to repair order RO-12345",
  severity: "success",
  employeeId: "EMP123",
  repairOrderNumber: "RO-12345",
  vehicleRegistration: "ABC123",
  timestamp: "2025-10-31T10:30:00.000Z"
}
```

## Socket.IO Events

### Server → Client Events
- `ReceiveNotification`: Broadcast notification to all clients

### Client → Server Events (Optional)
- `sendMessage`: Client can send custom messages
  ```javascript
  socket.emit('sendMessage', { message: 'Hello from client' });
  ```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 5000 |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |

## Project Structure

```
NotificationHub/
├── server.js           # Main server file
├── package.json        # Dependencies and scripts
├── .env               # Environment configuration
├── .env.example       # Environment template
├── README.md          # Documentation
└── Notification_backend.md  # Implementation guide
```

## Development

### Run in development mode with auto-reload:
```bash
npm run dev
```

### Run in production:
```bash
npm start
```

## Console Output

When the server starts, you'll see:
```
🚀 Server started successfully
📡 Server listening on port 5000
🌐 Webhook endpoint: http://localhost:5000/api/webhook/notification
🧪 Test endpoint: http://localhost:5000/api/test/notification
💚 Health check: http://localhost:5000/health
🔌 Socket.IO ready for connections
```

When a client connects:
```
✅ Client connected: abc123 (Total clients: 1)
```

When a webhook is received:
```
📬 Webhook received: { type: 'clock-on', message: '...', ... }
```

## Troubleshooting

### CORS Issues
- Ensure `FRONTEND_URL` in `.env` matches your frontend URL
- Check that credentials are enabled in both server and client

### Connection Issues
- Verify the server is running on the correct port
- Check firewall settings
- Ensure Socket.IO client version is compatible

### No Notifications Received
- Check browser console for connection status
- Verify webhook endpoint is receiving requests
- Check server logs for errors

## Security Considerations

1. **Authentication**: Add JWT token validation for production
2. **Webhook Validation**: Verify webhook signatures
3. **Rate Limiting**: Implement rate limiting on webhook endpoint
4. **CORS**: Restrict to specific domains in production
5. **Environment Variables**: Never commit `.env` to version control

## Next Steps

1. Install dependencies: `npm install`
2. Configure `.env` file
3. Start server: `npm run dev`
4. Test with cURL or Postman
5. Connect your frontend client
6. Configure webhook provider to send to your endpoint

## License

ISC
