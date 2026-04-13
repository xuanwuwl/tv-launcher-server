import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { logger } from './logger';

export interface Device {
  id: string;
  name: string;
  address: string;
  port: number;
  status: 'online' | 'offline' | 'connecting';
  autoStartApp: string;
  lastSeen: number;
  metadata?: Record<string, any>;
}

export interface DeviceStatus {
  status: string;
  app: string;
  network: string;
  version: string;
  platform: string;
  [key: string]: any;
}

export class DeviceManager extends EventEmitter {
  private devices: Map<string, Device> = new Map();
  private deviceSockets: Map<string, any> = new Map();
  private statusCache: Map<string, DeviceStatus> = new Map();

  registerDevice(socket: any, deviceId: string, deviceName: string): Device {
    const device: Device = {
      id: deviceId,
      name: deviceName,
      address: socket.remoteAddress || 'unknown',
      port: socket.remotePort || 0,
      status: 'online',
      autoStartApp: 'com.example.liveapp',
      lastSeen: Date.now()
    };

    this.devices.set(deviceId, device);
    this.deviceSockets.set(deviceId, socket);
    
    logger.info(`Device registered: ${deviceId} (${deviceName})`);
    this.emit('device_registered', device);

    return device;
  }

  removeDevice(deviceId: string): void {
    this.devices.delete(deviceId);
    this.deviceSockets.delete(deviceId);
    this.statusCache.delete(deviceId);
    logger.info(`Device removed: ${deviceId}`);
    this.emit('device_removed', deviceId);
  }

  getDevice(deviceId: string): Device | undefined {
    return this.devices.get(deviceId);
  }

  getAllDevices(): Device[] {
    return Array.from(this.devices.values());
  }

  updateDeviceStatus(deviceId: string, status: DeviceStatus): void {
    const device = this.devices.get(deviceId);
    if (device) {
      device.lastSeen = Date.now();
      if (status.app) {
        device.autoStartApp = status.app;
      }
    }
    this.statusCache.set(deviceId, status);
    this.emit('status_update', deviceId, status);
  }

  getDeviceStatus(deviceId: string): DeviceStatus | undefined {
    return this.statusCache.get(deviceId);
  }

  getDeviceSocket(deviceId: string): any {
    return this.deviceSockets.get(deviceId);
  }

  updateLastSeen(deviceId: string): void {
    const device = this.devices.get(deviceId);
    if (device) {
      device.lastSeen = Date.now();
      device.status = 'online';
    }
  }

  setDeviceOffline(deviceId: string): void {
    const device = this.devices.get(deviceId);
    if (device) {
      device.status = 'offline';
      logger.info(`Device went offline: ${deviceId}`);
      this.emit('device_offline', deviceId);
    }
  }

  getOnlineDevices(): Device[] {
    return this.getAllDevices().filter(d => d.status === 'online');
  }

  getDeviceCount(): { online: number; offline: number; total: number } {
    const all = this.getAllDevices();
    return {
      online: all.filter(d => d.status === 'online').length,
      offline: all.filter(d => d.status === 'offline').length,
      total: all.length
    };
  }
}
