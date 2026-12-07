import { io } from 'socket.io-client';
import { API_URL } from './config';
import { useAuth } from './store';

let socket = null;

export function getSocket() {
  const token = useAuth.getState().token;
  if (!token) return null;
  if (!socket) {
    socket = io(API_URL, { auth: { token }, transports: ['websocket', 'polling'], reconnection: true });
  }
  return socket;
}

export function closeSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
