import { useEffect } from 'react';
import { io } from 'socket.io-client';

/**
 * Subscribes to real-time note events for the signed-in user.
 * `onChange` is called with the event name and payload whenever a note changes
 * in any other tab or device.
 */
export function useNotesSocket(token, onChange) {
  useEffect(() => {
    if (!token) return undefined;
    const socket = io('/', { auth: { token }, transports: ['websocket', 'polling'] });
    const events = ['note:created', 'note:updated', 'note:deleted', 'notes:imported'];
    events.forEach((event) => socket.on(event, (payload) => onChange(event, payload)));
    return () => {
      socket.disconnect();
    };
  }, [token, onChange]);
}
