import net from 'node:net';

// Test-only preload. Blocks actual provider/SMTP sockets even when a mock is missing.
const connect = Object.getOwnPropertyDescriptor(net.Socket.prototype, 'connect').value;
net.Socket.prototype.connect = function (...args) {
  const input = Array.isArray(args[0]) ? args[0] : args;
  const first = input[0];
  const host = typeof first === 'object' && first !== null ? first.host : typeof input[1] === 'string' ? input[1] : 'localhost';
  if (typeof first === 'string' || (typeof first === 'object' && first?.path) || !['127.0.0.1', 'localhost', '::1'].includes(host ?? 'localhost')) {
    throw new Error('Test network refused: only loopback TCP is permitted');
  }
  return connect.apply(this, args);
};
const fetch = globalThis.fetch;
globalThis.fetch = function (input, options) {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
    return Promise.reject(new Error('Test network refused: external fetch requires an explicit mock'));
  }
  // Do not let an allowed loopback endpoint redirect onto the public network.
  return fetch(input, { ...options, redirect: 'error' });
};
