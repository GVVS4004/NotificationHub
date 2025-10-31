# SignalR Backend Service Guide

This guide explains how to build a backend service that receives webhook POST requests and pushes notifications to the frontend via SignalR.

## Architecture Overview

```
Webhook Provider → Your Backend Service → SignalR Hub → React Frontend
                   (Receives POST)       (Pushes data)  (Displays notification)
```

## Backend Service Requirements

You need to build a service with:
1. **Webhook Endpoint** - Receives POST requests from webhook provider
2. **SignalR Hub** - Maintains connections with frontend clients
3. **Hub Method** - Pushes notifications to connected clients

---

## Example Implementation (.NET/C#)

### 1. Install NuGet Packages

```bash
dotnet add package Microsoft.AspNetCore.SignalR
```

### 2. Create SignalR Hub (`NotificationHub.cs`)

```csharp
using Microsoft.AspNetCore.SignalR;

public class NotificationHub : Hub
{
    // This method is called when a client connects
    public override async Task OnConnectedAsync()
    {
        Console.WriteLine($"Client connected: {Context.ConnectionId}");
        await base.OnConnectedAsync();
    }

    // This method is called when a client disconnects
    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        Console.WriteLine($"Client disconnected: {Context.ConnectionId}");
        await base.OnDisconnectedAsync(exception);
    }

    // Optional: Method for clients to send messages
    public async Task SendMessage(string message)
    {
        await Clients.All.SendAsync("ReceiveNotification", new
        {
            message = message,
            type = "custom",
            severity = "info",
            timestamp = DateTime.UtcNow
        });
    }
}
```

### 3. Create Webhook Controller (`WebhookController.cs`)

```csharp
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;

[ApiController]
[Route("api/[controller]")]
public class WebhookController : ControllerBase
{
    private readonly IHubContext<NotificationHub> _hubContext;

    public WebhookController(IHubContext<NotificationHub> hubContext)
    {
        _hubContext = hubContext;
    }

    [HttpPost("notification")]
    public async Task<IActionResult> ReceiveWebhook([FromBody] WebhookPayload payload)
    {
        try
        {
            // Log the incoming webhook
            Console.WriteLine($"Webhook received: {payload.Message}");

            // Create notification object
            var notification = new
            {
                type = payload.Type ?? "notification",
                message = payload.Message,
                severity = payload.Severity ?? "info",
                employeeId = payload.EmployeeId,
                repairOrderNumber = payload.RepairOrderNumber,
                vehicleRegistration = payload.VehicleRegistration,
                timestamp = DateTime.UtcNow
            };

            // Push to all connected clients
            await _hubContext.Clients.All.SendAsync("ReceiveNotification", notification);

            return Ok(new { success = true });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error processing webhook: {ex.Message}");
            return StatusCode(500, new { error = ex.Message });
        }
    }
}

// Webhook payload model
public class WebhookPayload
{
    public string? Type { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Severity { get; set; }
    public string? EmployeeId { get; set; }
    public string? RepairOrderNumber { get; set; }
    public string? VehicleRegistration { get; set; }
}
```

### 4. Configure in `Program.cs` or `Startup.cs`

```csharp
var builder = WebApplication.CreateBuilder(args);

// Add services
builder.Services.AddControllers();
builder.Services.AddSignalR();

// Add CORS (important for frontend to connect)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:3000") // Your frontend URL
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Use CORS
app.UseCors("AllowFrontend");

app.UseRouting();
app.UseAuthentication(); // If using authentication
app.UseAuthorization();

// Map SignalR hub
app.MapHub<NotificationHub>("/notificationHub");

// Map controllers
app.MapControllers();

app.Run();
```

---

## Testing Your Setup

### Test 1: Send a webhook using cURL or Postman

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

### Test 2: Check SignalR connection in browser console

When your React app loads, you should see:
```
SignalR connected successfully
```

When you send a webhook, you should see:
```
Received notification: {type: "clock-on", message: "Clocked on...", ...}
```

---

## Frontend Configuration

Update your environment file to point to your SignalR hub:

### `.env.local` or `envs-local/development.env`

```env
VITE_NOTIFICATION_HUB_URL=http://localhost:5000/notificationHub
```

For production:
```env
VITE_NOTIFICATION_HUB_URL=https://your-api-domain.com/notificationHub
```

---

## Alternative: Node.js Implementation

If you prefer Node.js instead of .NET:

### Install packages

```bash
npm install express @microsoft/signalr body-parser
```

### Server (`server.js`)

```javascript
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const bodyParser = require('body-parser');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(bodyParser.json());

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Webhook endpoint
app.post('/api/webhook/notification', (req, res) => {
  try {
    const { type, message, severity, employeeId, repairOrderNumber } = req.body;

    const notification = {
      type: type || 'notification',
      message,
      severity: severity || 'info',
      employeeId,
      repairOrderNumber,
      timestamp: new Date()
    };

    // Broadcast to all connected clients
    io.emit('ReceiveNotification', notification);

    res.json({ success: true });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

**Note:** For Node.js, you'll need to update the frontend to use Socket.IO client instead of SignalR.

---

## Security Considerations

1. **Authentication**: Add JWT token validation in your hub
   ```csharp
   builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
       .AddJwtBearer(options => { /* configure */ });
   ```

2. **Webhook Validation**: Verify webhook signatures if your provider supports it

3. **CORS**: Only allow your frontend domain in production

4. **Rate Limiting**: Add rate limiting to webhook endpoint

---

## Webhook Provider Configuration

Configure your webhook provider to send POST requests to:
```
https://your-backend-domain.com/api/webhook/notification
```

With payload format:
```json
{
  "type": "clock-on",
  "message": "Your notification message",
  "severity": "info|success|warning|error",
  "employeeId": "EMP123",
  "repairOrderNumber": "RO-12345"
}
```

---

## Troubleshooting

1. **Connection fails**: Check CORS settings and hub URL
2. **No notifications**: Check browser console for SignalR connection status
3. **Authentication errors**: Ensure JWT token is valid
4. **Webhook not received**: Test with curl/Postman first

## Next Steps

1. Build your backend service using one of the examples above
2. Test the webhook endpoint with curl/Postman
3. Start your React frontend
4. Check browser console for "SignalR connected successfully"
5. Send test notifications!
