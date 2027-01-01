import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const [chats, setChats] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // Selected Chat or Group
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [replyTo, setReplyTo] = useState(null);
  const [typingUsers, setTypingUsers] = useState({}); // chatId -> [username]

  const { socket } = useSocket();
  const { user } = useAuth();
  
  // Keep activeChat ref to read its current value inside socket callbacks
  const activeChatRef = useRef(activeChat);
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Load Direct Chats list
  const loadChats = async () => {
    try {
      const res = await api.get('/chats');
      if (res.data.success) {
        setChats(res.data.chats);
      }
    } catch (err) {
      console.error('Error loading chats:', err.message);
    }
  };

  // Load Groups list
  const loadGroups = async () => {
    try {
      const res = await api.get('/groups');
      if (res.data.success) {
        setGroups(res.data.groups);
      }
    } catch (err) {
      console.error('Error loading groups:', err.message);
    }
  };

  // Select Chat or Group channel
  const selectChat = (chatOrGroup) => {
    if (activeChat) {
      socket?.emit('leaveRoom', activeChat._id);
    }
    
    setActiveChat(chatOrGroup);
    setMessages([]);
    setReplyTo(null);
    setPagination({ page: 1, totalPages: 1 });
    
    if (chatOrGroup) {
      socket?.emit('joinRoom', chatOrGroup._id);
      socket?.emit('messageSeen', { chatId: chatOrGroup._id, chatType: chatOrGroup.chatType === 'group' ? 'Group' : 'Chat' });
      loadMessages(chatOrGroup._id, 1);
      
      // Clear unread count locally
      if (chatOrGroup.chatType === 'group') {
        setGroups(prev => prev.map(g => g._id === chatOrGroup._id ? { ...g, unreadCount: 0 } : g));
      } else {
        setChats(prev => prev.map(c => c._id === chatOrGroup._id ? { ...c, unreadCount: 0 } : c));
      }
    }
  };

  // Load messages for specific chat with pagination
  const loadMessages = async (chatId, pageNum = 1, append = false) => {
    setLoadingMessages(true);
    try {
      const res = await api.get(`/messages/${chatId}?page=${pageNum}&limit=30`);
      if (res.data.success) {
        if (append) {
          setMessages(prev => [...res.data.messages, ...prev]);
        } else {
          setMessages(res.data.messages);
        }
        setPagination({
          page: res.data.pagination.page,
          totalPages: res.data.pagination.totalPages,
        });
      }
    } catch (err) {
      console.error('Error loading messages:', err.message);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Send message helper
  const sendNewMessage = async (messageText, attachmentFile = null) => {
    if (!activeChat) return { success: false, message: 'Select a conversation first.' };

    try {
      const formData = new FormData();
      formData.append('chatId', activeChat._id);
      formData.append('chatType', activeChat.chatType === 'group' ? 'Group' : 'Chat');
      
      if (messageText) {
        formData.append('message', messageText);
      }
      if (attachmentFile) {
        formData.append('attachment', attachmentFile);
      }
      if (replyTo) {
        formData.append('replyTo', replyTo._id);
      }

      // We upload via REST API for robust file processing. 
      // Server will save and emit the message to other socket listeners, so we receive it on socket.
      const res = await api.post('/messages', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        setReplyTo(null);
        // Alert socket room of the new message
        socket?.emit('sendMessage', {
          chatId: activeChat._id,
          chatType: activeChat.chatType === 'group' ? 'Group' : 'Chat',
          ...res.data.message
        });
      }
      return { success: Boolean(res.data.success), message: res.data.message };
    } catch (err) {
      console.error('Error sending message:', err.message);
      return { success: false, message: err.response?.data?.message || 'Could not send the message. Try again.' };
    }
  };

  // Edit Message
  const editSentMessage = async (messageId, newText) => {
    try {
      const res = await api.put(`/messages/${messageId}`, { message: newText });
      if (res.data.success) {
        setMessages(prev => prev.map(m => m._id === messageId ? res.data.message : m));
        socket?.emit('editMessage', { messageId, chatId: activeChat?._id, newMessage: newText });
      }
    } catch (err) {
      console.error('Error editing message:', err.message);
    }
  };

  // Delete Message
  const deleteSentMessage = async (messageId, type = 'me') => {
    try {
      const res = await api.delete(`/messages/${messageId}?type=${type}`);
      if (res.data.success) {
        if (type === 'everyone') {
          setMessages(prev =>
            prev.map(m =>
              m._id === messageId
                ? { ...m, deleted: true, message: 'This message was deleted', mediaUrl: '', fileName: '' }
                : m
            )
          );
          socket?.emit('deleteMessage', { messageId, chatId: activeChat?._id, type });
        } else {
          setMessages(prev => prev.filter(m => m._id !== messageId));
        }
      }
    } catch (err) {
      console.error('Error deleting message:', err.message);
    }
  };

  // React to Message
  const reactToMessage = async (messageId, emoji) => {
    try {
      const res = await api.post(`/messages/${messageId}/react`, { emoji });
      if (res.data.success) {
        setMessages(prev =>
          prev.map(m => (m._id === messageId ? { ...m, reactions: res.data.reactions } : m))
        );
        socket?.emit('messageReaction', {
          messageId,
          chatId: activeChat?._id,
          reactions: res.data.reactions,
        });
      }
    } catch (err) {
      console.error('Error reacting to message:', err.message);
    }
  };

  // Star Message
  const starMessage = async (messageId) => {
    try {
      const res = await api.post(`/messages/${messageId}/star`);
      if (res.data.success) {
        setMessages(prev =>
          prev.map(m => {
            if (m._id === messageId) {
              const isStarred = m.starredBy.includes(user._id);
              const starredBy = isStarred
                ? m.starredBy.filter(id => id !== user._id)
                : [...m.starredBy, user._id];
              return { ...m, starredBy };
            }
            return m;
          })
        );
      }
    } catch (err) {
      console.error('Error starring message:', err.message);
    }
  };

  // Handle Socket Events setup
  useEffect(() => {
    if (!socket) return;

    // Listen for live incoming messages
    socket.on('receiveMessage', (message) => {
      const active = activeChatRef.current;
      
      // If the message belongs to the current open chat, append it
      if (active && message.chatId.toString() === active._id.toString()) {
        setMessages(prev => {
          // Prevent duplicates
          if (prev.some(m => m._id === message._id)) return prev;
          return [...prev, message];
        });
        
        // Notify server that we read it immediately
        socket.emit('messageSeen', { chatId: active._id, chatType: active.chatType === 'group' ? 'Group' : 'Chat' });
      }

      // Update sidebar lists
      if (message.chatModel === 'Chat') {
        setChats(prev => {
          return prev.map(c => {
            if (c._id === message.chatId) {
              const isCurrentOpen = active && active._id === c._id;
              return {
                ...c,
                lastMessage: message,
                unreadCount: isCurrentOpen ? 0 : (c.unreadCount || 0) + 1,
                updatedAt: new Date().toISOString()
              };
            }
            return c;
          }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        });
      } else {
        setGroups(prev => {
          return prev.map(g => {
            if (g._id === message.chatId) {
              const isCurrentOpen = active && active._id === g._id;
              return {
                ...g,
                lastMessage: message,
                unreadCount: isCurrentOpen ? 0 : (g.unreadCount || 0) + 1,
                updatedAt: new Date().toISOString()
              };
            }
            return g;
          }).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        });
      }
    });

    // Listen for seen receipts
    socket.on('messageSeenUpdate', ({ chatId, userId }) => {
      const active = activeChatRef.current;
      if (active && active._id === chatId) {
        setMessages(prev => prev.map(m => m.sender === userId ? m : { ...m, seen: true }));
      }
    });

    socket.on('messageSeenUpdateGroup', ({ chatId, userId }) => {
      const active = activeChatRef.current;
      if (active && active._id === chatId) {
        setMessages(prev =>
          prev.map(m => (m.sender !== userId ? { ...m, seenBy: [...new Set([...m.seenBy, userId])] } : m))
        );
      }
    });

    // Listen for live edits
    socket.on('messageEditUpdate', ({ messageId, message }) => {
      setMessages(prev =>
        prev.map(m => (m._id === messageId ? { ...m, message, edited: true } : m))
      );
    });

    // Listen for live deletes
    socket.on('messageDeleteUpdate', ({ messageId, type }) => {
      setMessages(prev => {
        if (type === 'everyone') {
          return prev.map(m =>
            m._id === messageId
              ? { ...m, deleted: true, message: 'This message was deleted', mediaUrl: '', fileName: '' }
              : m
          );
        } else {
          return prev.filter(m => m._id !== messageId);
        }
      });
    });

    // Listen for reactions updates
    socket.on('messageReactionUpdate', ({ messageId, reactions }) => {
      setMessages(prev => prev.map(m => (m._id === messageId ? { ...m, reactions } : m)));
    });

    // Typing status listeners
    socket.on('typing', ({ roomId, username, userId }) => {
      setTypingUsers(prev => {
        const users = prev[roomId] || [];
        if (users.includes(username)) return prev;
        return { ...prev, [roomId]: [...users, username] };
      });
    });

    socket.on('stopTyping', ({ roomId, username }) => {
      setTypingUsers(prev => {
        const users = prev[roomId] || [];
        return { ...prev, [roomId]: users.filter(name => name !== username) };
      });
    });

    // Live unread notifications from other channels
    socket.on('newMessageNotification', ({ chatId, chatType, message, unreadCount }) => {
      const active = activeChatRef.current;
      if (active && active._id === chatId) return; // Ignore if open

      if (chatType === 'Chat') {
        setChats(prev =>
          prev.map(c => (c._id === chatId ? { ...c, lastMessage: message, unreadCount } : c))
        );
      } else {
        setGroups(prev =>
          prev.map(g => (g._id === chatId ? { ...g, lastMessage: message, unreadCount } : g))
        );
      }
    });

    return () => {
      socket.off('receiveMessage');
      socket.off('messageSeenUpdate');
      socket.off('messageSeenUpdateGroup');
      socket.off('messageEditUpdate');
      socket.off('messageDeleteUpdate');
      socket.off('messageReactionUpdate');
      socket.off('typing');
      socket.off('stopTyping');
      socket.off('newMessageNotification');
    };
  }, [socket]);

  return (
    <ChatContext.Provider
      value={{
        chats,
        groups,
        activeChat,
        messages,
        loadingMessages,
        pagination,
        replyTo,
        typingUsers,
        setChats,
        setGroups,
        setActiveChat,
        setReplyTo,
        selectChat,
        loadChats,
        loadGroups,
        loadMessages,
        sendNewMessage,
        editSentMessage,
        deleteSentMessage,
        reactToMessage,
        starMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
