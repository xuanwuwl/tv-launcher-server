# TV Launcher Server - Docker Edition
# Remote control backend for Android 4.4 STB devices

## Quick Start

### Using Docker Compose (Recommended)
```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f
```

### Using Docker directly
```bash
# Build image
docker build -t tv-launcher-server .

# Run container
docker run -d \
  --name tv-launcher-server \
  -p 7816:7816 \
  -p 8080:8080 \
  -v ./data:/app/data \
  tv-launcher-server
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| TCP_PORT | 7816 | TCP socket server port |
| HTTP_PORT | 8080 | HTTP API port |
| LOG_LEVEL | info | Logging level |
| HEARTBEAT_INTERVAL | 30000 | Heartbeat interval (ms) |
| MAX_CONNECTIONS | 100 | Max concurrent connections |
| DEVICE_TIMEOUT | 120000 | Device timeout (ms) |

## API Endpoints

### HTTP API (Port 8080)
- `GET /health` - Health check
- `GET /devices` - List all registered devices
- `GET /devices/:id/status` - Get device status
- `POST /devices/:id/command` - Send command to device
- `POST /devices/:id/change-app` - Change auto-start app
- `GET /devices/:id/apps` - List installed apps

### TCP Protocol (Port 7816)
Raw socket communication with devices:

```
# Device registration
REGISTER:device_id:device_name

# Server commands to device
CMD_PING
CMD_GET_STATUS
CMD_CHANGE_APP:com.package.name
CMD_LAUNCH:com.package.name
CMD_GET_APPS
CMD_REBOOT

# Heartbeat
HEARTBEAT
```

## WebSocket (Port 8080/ws)
Real-time communication for web dashboard:
```
ws://localhost:8080/ws
```

## Data Storage
- `./data/devices.json` - Device registry
- `./data/commands.log` - Command history

## Build Arguments
```bash
# Multi-stage build for smaller image
docker build --build-arg NODE_ENV=production -t tv-launcher-server .
```
