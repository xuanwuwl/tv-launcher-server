import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { DeviceManager } from './services/DeviceManager';
import { CommandExecutor } from './services/CommandExecutor';
import { logger } from './services/logger';
import deviceRoutes from './routes/devices';

const app = express();
const server = http.createServer(app);

// Configuration
const TCP_PORT = parseInt(process.env.TCP_PORT || '7816');
const HTTP_PORT = parseInt(process.env.HTTP_PORT || '8080');
const WS_PATH = process.env.WS_PATH || '/ws';

// Initialize services
const deviceManager = new DeviceManager();
const commandExecutor = new CommandExecutor(deviceManager);

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Device routes
app.use('/devices', deviceRoutes(deviceManager, commandExecutor));

// WebSocket for real-time updates
const wss = new WebSocketServer({ server, path: WS_PATH });

wss.on('connection', (ws: WebSocket) => {
  logger.info('WebSocket client connected');

  // Send device list updates
  const sendUpdate = () => {
    const devices = deviceManager.getAllDevices();
    ws.send(JSON.stringify({ type: 'devices_update', devices }));
  };

  sendUpdate();

  ws.on('message', (data: Buffer) => {
    try {
      const msg = JSON.parse(data.toString());
      logger.debug('WS message:', msg);

      if (msg.type === 'get_devices') {
        sendUpdate();
      }
    } catch (e) {
      logger.error('Invalid WS message');
    }
  });

  ws.on('close', () => {
    logger.info('WebSocket client disconnected');
  });
});

// Broadcast to all WebSocket clients
export function broadcast(message: object) {
  const data = JSON.stringify(message);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

// Error handling
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  logger.error('HTTP error:', err);
  res.status(500).json({ error: err.message });
});

// Start server
server.listen(HTTP_PORT, () => {
  logger.info(`HTTP server running on port ${HTTP_PORT}`);
  logger.info(`WebSocket server running on ws://localhost:${HTTP_PORT}${WS_PATH}`);
  logger.info(`TCP server running on port ${TCP_PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down...');
  server.close(() => {
    process.exit(0);
  });
});

export { app, server, deviceManager, commandExecutor };
