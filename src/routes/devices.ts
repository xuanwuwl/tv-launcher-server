import { Router, Request, Response } from 'express';
import { DeviceManager } from '../services/DeviceManager';
import { CommandExecutor } from '../services/CommandExecutor';
import { logger } from '../services/logger';

export default function deviceRoutes(
  deviceManager: DeviceManager,
  commandExecutor: CommandExecutor
): Router {
  const router = Router();

  // Get all devices
  router.get('/', (_req: Request, res: Response) => {
    const devices = deviceManager.getAllDevices();
    const stats = deviceManager.getDeviceCount();
    res.json({ devices, stats });
  });

  // Get single device
  router.get('/:id', (req: Request, res: Response) => {
    const device = deviceManager.getDevice(req.params.id);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const status = deviceManager.getDeviceStatus(req.params.id);
    res.json({ device, status });
  });

  // Get device status
  router.get('/:id/status', async (req: Request, res: Response) => {
    const result = await commandExecutor.getStatus(req.params.id);
    if (result.success) {
      res.json({ success: true, status: result.data });
    } else {
      res.status(500).json({ success: false, error: result.message });
    }
  });

  // List installed apps
  router.get('/:id/apps', async (req: Request, res: Response) => {
    const result = await commandExecutor.getApps(req.params.id);
    if (result.success) {
      const apps = result.message.split(',').filter(Boolean);
      res.json({ success: true, apps });
    } else {
      res.status(500).json({ success: false, error: result.message });
    }
  });

  // Send command to device
  router.post('/:id/command', async (req: Request, res: Response) => {
    const { command, args } = req.body;
    
    if (!command) {
      return res.status(400).json({ error: 'Command is required' });
    }

    const result = await commandExecutor.executeCommand(req.params.id, command, args);
    res.json(result);
  });

  // Change auto-start app
  router.post('/:id/change-app', async (req: Request, res: Response) => {
    const { packageName } = req.body;
    
    if (!packageName) {
      return res.status(400).json({ error: 'packageName is required' });
    }

    const result = await commandExecutor.changeAutoStartApp(req.params.id, packageName);
    res.json(result);
  });

  // Launch app
  router.post('/:id/launch', async (req: Request, res: Response) => {
    const { packageName } = req.body;
    
    if (!packageName) {
      return res.status(400).json({ error: 'packageName is required' });
    }

    const result = await commandExecutor.launchApp(req.params.id, packageName);
    res.json(result);
  });

  // Reboot device
  router.post('/:id/reboot', async (req: Request, res: Response) => {
    const result = await commandExecutor.reboot(req.params.id);
    res.json(result);
  });

  return router;
}
