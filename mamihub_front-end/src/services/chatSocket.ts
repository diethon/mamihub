import { io } from 'socket.io-client';
import { accessToken, apiOrigin } from '../api/client';
export function createChatSocket() {
  return io(`${apiOrigin}/chat`, { transports: ['websocket'], autoConnect: false, auth: callback => callback({ token: accessToken() }), reconnectionDelay: 1000, reconnectionDelayMax: 10000 });
}
