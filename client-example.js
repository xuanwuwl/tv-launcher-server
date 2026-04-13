#!/usr/bin/env node
/**
 * TV Launcher Server - Simple Python Client Example
 * 
 * This is a reference implementation showing how to communicate
 * with the TV Launcher server via TCP socket.
 * 
 * Run: node client-example.js
 */

const net = require('net');

const SERVER_HOST = process.env.SERVER_HOST || 'localhost';
const SERVER_PORT = parseInt(process.env.SERVER_PORT || '8080');

class TVLauncherClient {
  constructor(host = SERVER_HOST, port = SERVER_PORT) {
    this.host = host;
    this.port = port;
  }

  /**
   * Make HTTP request to the server
   */
  async request(method, path, body = null) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: this.host,
        port: this.port,
        path: path,
        method: method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(data);
          }
        });
      });

      req.on('error', reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  }

  // HTTP API methods
  async getHealth() {
    return this.request('GET', '/health');
  }

  async getDevices() {
    return this.request('GET', '/devices');
  }

  async getDeviceStatus(deviceId) {
    return this.request('GET', `/devices/${deviceId}/status`);
  }

  async changeAutoStartApp(deviceId, packageName) {
    return this.request('POST', `/devices/${deviceId}/change-app`, { packageName });
  }

  async launchApp(deviceId, packageName) {
    return this.request('POST', `/devices/${deviceId}/launch`, { packageName });
  }

  async reboot(deviceId) {
    return this.request('POST', `/devices/${deviceId}/reboot`);
  }
}

// Demo usage
async function demo() {
  const client = new TVLauncherClient();

  console.log('=== TV Launcher Server Client Demo ===\n');

  // Health check
  console.log('1. Health Check:');
  try {
    const health = await client.getHealth();
    console.log('   ', health);
  } catch (e) {
    console.log('   Server not available:', e.message);
  }

  // Get devices
  console.log('\n2. List Devices:');
  try {
    const result = await client.getDevices();
    console.log('   Total devices:', result.stats?.total || 0);
    console.log('   Online:', result.stats?.online || 0);
  } catch (e) {
    console.log('   Error:', e.message);
  }

  console.log('\n=== Usage Examples ===');
  console.log(`
API Usage:
  // Get all devices
  const devices = await client.getDevices();
  
  // Get device status
  const status = await client.getDeviceStatus('device-id');
  
  // Change auto-start app
  await client.changeAutoStartApp('device-id', 'com.example.newapp');
  
  // Launch an app
  await client.launchApp('device-id', 'com.example.app');
  
  // Reboot device
  await client.reboot('device-id');
`);
}

const http = require('http');
demo().catch(console.error);
