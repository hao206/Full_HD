import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';

let socketInstance = null;

export function useSocket() {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const initialized = useRef(false);

  useEffect(() => {
    if (!user || initialized.current) return;
    initialized.current = true;

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

    socketInstance = io(SOCKET_URL, {
      auth: { userId: user.id, username: user.username },
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling'],
    });

    socketInstance.on('connect', () => {
      console.log('🔌 Socket connected:', socketInstance.id);
    });

    socketInstance.on('notification:new', (notif) => {
      addNotification(notif);
    });

    socketInstance.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
    });

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
        initialized.current = false;
      }
    };
  }, [user, addNotification]);

  const joinProjectRoom = useCallback((projectId) => {
    socketInstance?.emit('chat:join', { projectId });
  }, []);

  const leaveProjectRoom = useCallback((projectId) => {
    socketInstance?.emit('chat:leave', { projectId });
  }, []);

  const sendMessage = useCallback((projectId, content) => {
    socketInstance?.emit('chat:message', { projectId, content });
  }, []);

  const onChatMessage = useCallback((handler) => {
    socketInstance?.on('chat:message', handler);
    return () => socketInstance?.off('chat:message', handler);
  }, []);

  const onChatHistory = useCallback((handler) => {
    socketInstance?.on('chat:history', handler);
    return () => socketInstance?.off('chat:history', handler);
  }, []);

  const onChatSettings = useCallback((handler) => {
    socketInstance?.on('chat:settings', handler);
    return () => socketInstance?.off('chat:settings', handler);
  }, []);

  const onChatCleared = useCallback((handler) => {
    socketInstance?.on('chat:cleared', handler);
    return () => socketInstance?.off('chat:cleared', handler);
  }, []);

  return {
    socket: socketInstance,
    joinProjectRoom,
    leaveProjectRoom,
    sendMessage,
    onChatMessage,
    onChatHistory,
    onChatSettings,
    onChatCleared,
  };
}
