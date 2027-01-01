import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const token = localStorage.getItem('token');
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    
    // Connect to Socket.io server
    const newSocket = io(socketUrl, {
      auth: { token },
      transports: ['websocket'], // Ensure pure websocket connection
    });

    setSocket(newSocket);

    // Register generic listeners
    newSocket.on('connect', () => {
      console.log('Socket.io connected successfully:', newSocket.id);
    });

    newSocket.on('activeUsersList', (usersList) => {
      setOnlineUsers(usersList);
    });

    newSocket.on('userOnline', ({ userId }) => {
      setOnlineUsers(prev => Array.from(new Set([...prev, userId])));
    });

    newSocket.on('userOffline', ({ userId }) => {
      setOnlineUsers(prev => prev.filter(id => id !== userId));
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error.message);
    });

    // Cleanup on unmount or user change
    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const isUserOnline = (userId) => {
    return onlineUsers.includes(userId?.toString());
  };

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, isUserOnline }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
