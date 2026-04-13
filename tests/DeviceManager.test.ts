import { DeviceManager, Device, DeviceStatus } from '../src/services/DeviceManager';

describe('DeviceManager', () => {
  let deviceManager: DeviceManager;

  beforeEach(() => {
    deviceManager = new DeviceManager();
  });

  it('should register a device', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    const device = deviceManager.registerDevice(mockSocket as any, 'device-001', 'Living Room TV');
    
    expect(device.id).toBe('device-001');
    expect(device.name).toBe('Living Room TV');
    expect(device.status).toBe('online');
  });

  it('should get device by id', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Test Device');
    
    const device = deviceManager.getDevice('device-001');
    expect(device).toBeDefined();
    expect(device?.name).toBe('Test Device');
  });

  it('should return undefined for non-existent device', () => {
    const device = deviceManager.getDevice('non-existent');
    expect(device).toBeUndefined();
  });

  it('should get all devices', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Device 1');
    deviceManager.registerDevice(mockSocket as any, 'device-002', 'Device 2');
    
    const devices = deviceManager.getAllDevices();
    expect(devices).toHaveLength(2);
  });

  it('should update device status', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Test Device');
    
    const status: DeviceStatus = {
      status: 'running',
      app: 'com.example.liveapp',
      network: 'Connected',
      version: '1.0',
      platform: 'Android 4.4'
    };
    
    deviceManager.updateDeviceStatus('device-001', status);
    
    const cachedStatus = deviceManager.getDeviceStatus('device-001');
    expect(cachedStatus).toEqual(status);
  });

  it('should remove device', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Test Device');
    
    deviceManager.removeDevice('device-001');
    
    const device = deviceManager.getDevice('device-001');
    expect(device).toBeUndefined();
  });

  it('should get device count', () => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Device 1');
    deviceManager.registerDevice(mockSocket as any, 'device-002', 'Device 2');
    
    const counts = deviceManager.getDeviceCount();
    expect(counts.total).toBe(2);
    expect(counts.online).toBe(2);
    expect(counts.offline).toBe(0);
  });

  it('should emit events', (done) => {
    const mockSocket = { remoteAddress: '192.168.1.100', remotePort: 12345 };
    
    deviceManager.on('device_registered', (device: Device) => {
      expect(device.id).toBe('device-001');
      done();
    });
    
    deviceManager.registerDevice(mockSocket as any, 'device-001', 'Test Device');
  });
});
