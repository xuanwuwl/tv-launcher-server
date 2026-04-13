import { DeviceManager, DeviceStatus } from './DeviceManager';
import { logger } from './logger';

export interface CommandResult {
  success: boolean;
  message: string;
  data?: any;
}

export class CommandExecutor {
  constructor(private deviceManager: DeviceManager) {}

  async executeCommand(deviceId: string, command: string, args?: string): Promise<CommandResult> {
    const socket = this.deviceManager.getDeviceSocket(deviceId);
    
    if (!socket) {
      return { success: false, message: 'Device not connected' };
    }

    try {
      return await this.sendCommand(socket, command, args);
    } catch (error: any) {
      logger.error(`Command failed for ${deviceId}: ${command}`, error);
      return { success: false, message: error.message };
    }
  }

  private sendCommand(socket: any, command: string, args?: string): Promise<CommandResult> {
    return new Promise((resolve) => {
      const fullCommand = args ? `${command}:${args}` : command;
      
      // Set up response handler
      const timeout = setTimeout(() => {
        socket.removeListener('data', dataHandler);
        resolve({ success: false, message: 'Command timeout' });
      }, 10000);

      const dataHandler = (data: Buffer) => {
        const response = data.toString().trim();
        clearTimeout(timeout);
        socket.removeListener('data', dataHandler);

        if (response.startsWith('OK:')) {
          resolve({
            success: true,
            message: response.substring(3),
            data: this.parseResponse(response.substring(3))
          });
        } else if (response.startsWith('ERR:')) {
          resolve({
            success: false,
            message: response.substring(4)
          });
        } else {
          resolve({
            success: true,
            message: response,
            data: response
          });
        }
      };

      socket.once('data', dataHandler);
      socket.write(fullCommand + '\n', (err: any) => {
        if (err) {
          clearTimeout(timeout);
          socket.removeListener('data', dataHandler);
          resolve({ success: false, message: err.message });
        }
      });
    });
  }

  private parseResponse(data: string): any {
    try {
      // Try JSON first
      if (data.startsWith('{')) {
        return JSON.parse(data);
      }
      return data;
    } catch {
      return data;
    }
  }

  async ping(deviceId: string): Promise<CommandResult> {
    return this.executeCommand(deviceId, 'CMD_PING');
  }

  async getStatus(deviceId: string): Promise<CommandResult> {
    const result = await this.executeCommand(deviceId, 'CMD_GET_STATUS');
    if (result.success && result.data && typeof result.data === 'object') {
      this.deviceManager.updateDeviceStatus(deviceId, result.data as DeviceStatus);
    }
    return result;
  }

  async changeAutoStartApp(deviceId: string, packageName: string): Promise<CommandResult> {
    const result = await this.executeCommand(deviceId, 'CMD_CHANGE_APP', packageName);
    if (result.success) {
      const device = this.deviceManager.getDevice(deviceId);
      if (device) {
        device.autoStartApp = packageName;
      }
    }
    return result;
  }

  async launchApp(deviceId: string, packageName: string): Promise<CommandResult> {
    return this.executeCommand(deviceId, 'CMD_LAUNCH', packageName);
  }

  async getApps(deviceId: string): Promise<CommandResult> {
    return this.executeCommand(deviceId, 'CMD_GET_APPS');
  }

  async reboot(deviceId: string): Promise<CommandResult> {
    return this.executeCommand(deviceId, 'CMD_REBOOT');
  }
}
