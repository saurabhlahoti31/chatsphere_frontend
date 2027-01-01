import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../api';
import { RiDiscussFill } from 'react-icons/ri';
import { getMediaUrl } from '../../utils/media';
import { 
  IoSend, 
  IoAttach, 
  IoHappy, 
  IoChevronDown, 
  IoClose, 
  IoArrowBack,
  IoArrowRedo, 
  IoPencil, 
  IoTrash, 
  IoStar, 
  IoStarOutline,
  IoCall, 
  IoVideocam, 
  IoEllipsisVertical,
  IoInformationCircle,
  IoPin
} from 'react-icons/io5';

const ChatArea = ({ onToggleProfile, onCallInitiate, onBackToChats }) => {
  const { 
    activeChat, 
    messages, 
    pagination, 
    loadMessages, 
    sendNewMessage, 
    editSentMessage, 
    deleteSentMessage, 
    reactToMessage, 
    starMessage,
    replyTo,
    setReplyTo,
    typingUsers
  } = useChat();

  const { user: currentUser } = useAuth();
  const { socket, isUserOnline } = useSocket();
  
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  
  // Message edit state
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  
  // Search in messages local filter
  const [showSearchBox, setShowSearchBox] = useState(false);
  const [searchMsgQuery, setSearchMsgQuery] = useState('');
  
  // Pinned messages state
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState([]);

  const messagesEndRef = useRef(null);
  const chatScrollContainerRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Load pinned messages when chat changes
  useEffect(() => {
    if (activeChat) {
      fetchPinnedMessages();
    }
  }, [activeChat]);

  const fetchPinnedMessages = async () => {
    try {
      const res = await api.get(`/messages/${activeChat._id}`);
      if (res.data.success) {
        // filter pinned messages locally
        const pinned = res.data.messages.filter(m => m.starredBy?.includes(currentUser._id)); // we can use star as pin or we can map starred
        setPinnedMessages(pinned);
      }
    } catch (e) {
      console.error(e.message);
    }
  };

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle typing indicator trigger
  const handleInputChange = (e) => {
    setInputText(e.target.value);
    
    if (!socket || !activeChat) return;

    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { roomId: activeChat._id, username: currentUser.username });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket.emit('stopTyping', { roomId: activeChat._id });
    }, 2000);
  };

  // Infinite Scroll older messages when scrolled to top
  const handleScroll = () => {
    const container = chatScrollContainerRef.current;
    if (!container) return;
    
    // Check if scrolled to top and if there are more pages
    if (container.scrollTop === 0 && pagination.page < pagination.totalPages) {
      const currentScrollHeight = container.scrollHeight;
      loadMessages(activeChat._id, pagination.page + 1, true).then(() => {
        // adjust scroll position after loading older messages
        setTimeout(() => {
          container.scrollTop = container.scrollHeight - currentScrollHeight;
        }, 50);
      });
    }
  };

  // Submit send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (isSending || (!inputText.trim() && !selectedFile)) return;

    // Send typing stop signal
    if (socket && activeChat) {
      socket.emit('stopTyping', { roomId: activeChat._id });
      setIsTyping(false);
    }

    setIsSending(true);
    setSendError('');
    const result = await sendNewMessage(inputText, selectedFile);
    setIsSending(false);
    if (!result?.success) {
      setSendError(result?.message || 'Could not send the message. Try again.');
      return;
    }
    setInputText('');
    setSelectedFile(null);
    setShowEmojiPicker(false);
  };

  // Drag and Drop files handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  // Handle Emoji Selection
  const emojis = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '🚀', '💯', '✨'];
  const handleEmojiClick = (emoji) => {
    setInputText(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  // Handle Message Edit Submit
  const handleEditSubmit = async (messageId) => {
    if (!editText.trim()) return;
    await editSentMessage(messageId, editText);
    setEditingMessageId(null);
    setEditText('');
  };

  // Check online status of recipient
  const isOnline = activeChat && activeChat.chatType !== 'group' && isUserOnline(activeChat.recipient?._id);

  if (!activeChat) {
    return (
      <div className="chat-window justify-center align-center flex-col animate-fade-in" style={{ padding: '40px', textAlign: 'center', background: 'radial-gradient(circle at 50% 50%, rgba(88, 101, 242, 0.05), transparent 60%), var(--bg-primary)' }}>
        <div className="glass-panel" style={{
          maxWidth: '520px',
          padding: '40px',
          borderRadius: 'var(--border-radius-lg)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, var(--brand) 0%, #4752c4 100%)',
            width: '80px',
            height: '80px',
            borderRadius: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px rgba(88, 101, 242, 0.4)',
            transform: 'rotate(-5deg)'
          }}>
            <RiDiscussFill size={44} color="#ffffff" style={{ transform: 'rotate(5deg)' }} />
          </div>
          
          <h2 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-normal)' }}>Welcome to ChatSphere</h2>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
            A premium real-time communication platform. Start sharing, voice/video calling, and collaborating with groups and friends instantly.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            width: '100%',
            marginTop: '10px'
          }}>
            <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--border-radius-md)', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'left' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--brand)', marginBottom: '4px' }}>⚡ Real-Time</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Powered by WebSockets for instant messages & reactions.</div>
            </div>
            <div style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--border-radius-md)', border: '1px solid rgba(255,255,255,0.05)', textAlign: 'left' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--color-online)', marginBottom: '4px' }}>📞 HQ Calls</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>High-definition native peer-to-peer audio & video calling.</div>
            </div>
          </div>

          <div style={{ fontSize: '13px', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '16px', width: '100%', marginTop: '10px' }}>
            👈 Select a direct chat or join a group channel to begin!
          </div>
        </div>
      </div>
    );
  }

  // Filter messages by local search query if active
  const filteredMessages = messages.filter(m => {
    if (!searchMsgQuery) return true;
    return m.message?.toLowerCase().includes(searchMsgQuery.toLowerCase());
  });

  return (
    <div 
      className="chat-window"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Chat Window Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          <button type="button" className="chat-back-button" onClick={onBackToChats} aria-label="Back to conversations">
            <IoArrowBack size={22} />
          </button>
          <div className="avatar-wrapper">
            {activeChat.chatType === 'group' ? (
              activeChat.groupImage ? (
                <img src={getMediaUrl(activeChat.groupImage)} alt={activeChat.groupName} className="avatar" />
              ) : (
                <div className="avatar">{activeChat.groupName[0]}</div>
              )
            ) : (
              activeChat.recipient?.avatar ? (
                <img src={getMediaUrl(activeChat.recipient.avatar)} alt={activeChat.recipient.name} className="avatar" />
              ) : (
                <div className="avatar">{activeChat.recipient?.name?.[0]}</div>
              )
            )}
            {activeChat.chatType !== 'group' && (
              <span className={`status-indicator ${isOnline ? 'online' : 'offline'}`}></span>
            )}
          </div>
          <div className="chat-header-text">
            <h3>{activeChat.chatType === 'group' ? activeChat.groupName : activeChat.recipient?.name}</h3>
            <p>
              {activeChat.chatType === 'group' 
                ? `${activeChat.members.length} members` 
                : isOnline 
                  ? 'Online' 
                  : activeChat.recipient?.customStatus || 'Offline'
              }
            </p>
          </div>
        </div>

        {/* Action Header controls */}
        <div className="chat-header-actions">
          {activeChat.chatType !== 'group' && (
            <>
              <button onClick={() => onCallInitiate('voice')} title="Audio Call"><IoCall size={20} /></button>
              <button onClick={() => onCallInitiate('video')} title="Video Call"><IoVideocam size={20} /></button>
            </>
          )}
          <button onClick={() => setShowSearchBox(prev => !prev)} title="Search message history"><IoEllipsisVertical size={20} /></button>
          <button onClick={onToggleProfile} title="Channel Details"><IoInformationCircle size={20} /></button>
        </div>
      </div>

      {/* Message local Searchbox */}
      {showSearchBox && (
        <div className="chat-search-bar" style={{ padding: '8px 16px', display: 'flex', backgroundColor: 'var(--bg-secondary)', gap: '12px' }}>
          <input 
            type="text" 
            placeholder="Search inside this conversation..." 
            className="input-field" 
            value={searchMsgQuery}
            onChange={(e) => setSearchMsgQuery(e.target.value)}
            style={{ flex: 1, height: '32px' }}
          />
          <button onClick={() => { setSearchMsgQuery(''); setShowSearchBox(false); }} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }}>Close</button>
        </div>
      )}

      {/* Messages Scroll Panel */}
      <div 
        className="messages-list-container" 
        ref={chatScrollContainerRef}
        onScroll={handleScroll}
      >
        {filteredMessages.map((msg, index) => {
          const isSender = msg.sender._id === currentUser._id;
          const replyMsg = msg.replyTo;
          const hasReacted = (emoji) => msg.reactions?.some(r => r.emoji === emoji && (r.user?._id || r.user)?.toString() === currentUser._id?.toString());

          return (
            <div key={msg._id} className={`message-row ${isSender ? 'sender' : 'receiver'} animate-fade-in`}>
              <div className="message-bubble-wrapper">
                {!isSender && (
                  <div className="avatar" style={{ width: '32px', height: '32px' }}>
                    {msg.sender.avatar ? (
                      <img src={getMediaUrl(msg.sender.avatar)} alt={msg.sender.name} className="avatar" style={{ width: '32px', height: '32px' }} />
                    ) : (
                      msg.sender.name?.[0]
                    )}
                  </div>
                )}

                <div className="flex-col">
                  {/* Reply Reference Preview box */}
                  {replyMsg && (
                    <div className="reply-reference-bar" style={{ borderRadius: 'var(--border-radius-sm)', marginBottom: '4px', fontSize: '11px', padding: '4px 8px' }}>
                      <span>Replying to <strong>{replyMsg.sender?.name}</strong>: {replyMsg.message || 'Media file'}</span>
                    </div>
                  )}

                  <div className="message-bubble">
                    <div className="message-meta">
                      <span className="message-sender-name">{isSender ? 'You' : msg.sender.name}</span>
                      <span className="message-time">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {msg.edited && <span className="message-edited">(edited)</span>}
                    </div>

                    {editingMessageId === msg._id ? (
                      <div className="flex gap-sm align-center">
                        <input 
                          type="text" 
                          className="input-field" 
                          value={editText} 
                          onChange={(e) => setEditText(e.target.value)} 
                          style={{ padding: '6px' }}
                        />
                        <button onClick={() => handleEditSubmit(msg._id)} style={{ color: 'var(--color-online)' }}><IoSend /></button>
                        <button onClick={() => setEditingMessageId(null)} style={{ color: 'var(--text-danger)' }}><IoClose /></button>
                      </div>
                    ) : (
                      <div className="message-content">
                        {msg.deleted ? (
                          <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>{msg.message}</span>
                        ) : (
                          msg.message
                        )}

                        {/* Attachment Media Rendering */}
                        {!msg.deleted && msg.mediaUrl && (
                          <div style={{ marginTop: '8px' }}>
                            {msg.messageType === 'image' && (
                              <img src={getMediaUrl(msg.mediaUrl)} alt="attachment" className="media-attachment" onClick={() => window.open(getMediaUrl(msg.mediaUrl))} />
                            )}
                            {msg.messageType === 'video' && (
                              <video src={getMediaUrl(msg.mediaUrl)} controls className="media-attachment" style={{ maxHeight: '250px' }} />
                            )}
                            {msg.messageType === 'audio' && (
                              <audio src={getMediaUrl(msg.mediaUrl)} controls style={{ width: '100%', marginTop: '6px' }} />
                            )}
                            {msg.messageType === 'file' && (
                              <a href={getMediaUrl(msg.mediaUrl)} target="_blank" rel="noopener noreferrer" className="file-attachment-box">
                                <div className="file-attachment-box-details">
                                  <div className="file-attachment-name">{msg.fileName || 'Download Attachment'}</div>
                                  <div className="file-attachment-size">{(msg.fileSize / 1024 / 1024).toFixed(2)} MB</div>
                                </div>
                                <IoAttach size={24} />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Reactions pills list */}
                    {msg.reactions && msg.reactions.length > 0 && (
                      <div className="message-reactions">
                        {/* Group reactions by emoji type */}
                        {Array.from(new Set(msg.reactions.map(r => r.emoji))).map(emoji => {
                          const count = msg.reactions.filter(r => r.emoji === emoji).length;
                          const userReacted = msg.reactions.some(r => r.emoji === emoji && (r.user?._id || r.user)?.toString() === currentUser._id?.toString());
                          return (
                            <div 
                              key={emoji} 
                              className={`message-reaction-pill ${userReacted ? 'reacted' : ''}`}
                              onClick={() => reactToMessage(msg._id, emoji)}
                            >
                              <span>{emoji}</span>
                              <span>{count}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Hover options controls overlay */}
                {!msg.deleted && (
                  <div className="flex gap-sm message-actions-overlay" style={{ 
                    marginLeft: '12px', 
                    alignSelf: 'center', 
                    opacity: 0, 
                    transition: 'opacity 0.2s',
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}>
                    <button onClick={() => reactToMessage(msg._id, '👍')} title="Thumb Up">👍</button>
                    <button onClick={() => reactToMessage(msg._id, '❤️')} title="Heart">❤️</button>
                    <button onClick={() => setReplyTo(msg)} title="Reply"><IoArrowRedo size={14} /></button>
                    {isSender && (
                      <>
                        <button onClick={() => { setEditingMessageId(msg._id); setEditText(msg.message); }} title="Edit"><IoPencil size={14} /></button>
                        <button onClick={() => deleteSentMessage(msg._id, 'everyone')} title="Delete for Everyone" style={{ color: 'var(--text-danger)' }}><IoTrash size={14} /></button>
                      </>
                    )}
                    <button onClick={() => starMessage(msg._id)} title="Star message">
                      {msg.starredBy?.includes(currentUser._id) ? <IoStar size={14} color="var(--color-idle)" /> : <IoStarOutline size={14} />}
                    </button>
                  </div>
                )}
              </div>
              
              <style dangerouslySetInnerHTML={{__html: `
                .message-row:hover .message-actions-overlay {
                  opacity: 1 !important;
                }
              `}} />
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing Indicators text */}
      {typingUsers[activeChat._id] && typingUsers[activeChat._id].length > 0 && (
        <div style={{ padding: '0 24px', fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: '4px' }}>
          {typingUsers[activeChat._id].join(', ')} {typingUsers[activeChat._id].length === 1 ? 'is' : 'are'} typing...
        </div>
      )}

      {/* Drag & Drop Overlay */}
      {isDragOver && (
        <div className="drag-drop-overlay">
          Drop attachment here to upload
        </div>
      )}

      {/* Input controls container */}
      <div className="chat-input-area">
        {sendError && <p role="alert" style={{ color: 'var(--text-danger)' }}>{sendError}</p>}
        {/* Reply Context Active Header */}
        {replyTo && (
          <div className="reply-reference-bar">
            <span>Replying to <strong>{replyTo.sender?.name}</strong></span>
            <button onClick={() => setReplyTo(null)} style={{ color: 'var(--text-danger)' }}><IoClose size={16} /></button>
          </div>
        )}

        {/* Selected File Attachment indicator */}
        {selectedFile && (
          <div style={{ padding: '8px 12px', background: 'var(--bg-secondary)', borderRadius: '4px', marginBottom: '8px', display: 'flex', justifyContent: 'between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px' }}>Attachment: <strong>{selectedFile.name}</strong></span>
            <button onClick={() => setSelectedFile(null)} style={{ color: 'var(--text-danger)' }}><IoClose size={16} /></button>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="chat-input-wrapper">
          {/* File upload click trigger */}
          <label style={{ cursor: 'pointer', display: 'flex', color: 'var(--text-muted)' }} title="Attach file">
            <input 
              type="file" 
              style={{ display: 'none' }} 
              onChange={(e) => setSelectedFile(e.target.files[0])} 
            />
            <IoAttach size={22} />
          </label>

          <input 
            type="text" 
            placeholder={selectedFile ? "Add a message about the file..." : "Type a message..."} 
            className="chat-input"
            value={inputText}
            onChange={handleInputChange}
          />

          <div className="chat-input-controls">
            <button type="button" onClick={() => setShowEmojiPicker(prev => !prev)} title="Emojis">
              <IoHappy size={22} />
            </button>
            <button type="submit" disabled={isSending} style={{ color: 'var(--brand)' }} title="Send"><IoSend size={22} /></button>
          </div>
        </form>

        {/* Inline Emoji Selector Panel */}
        {showEmojiPicker && (
          <div className="glass-panel chat-emoji-picker" style={{
            position: 'absolute',
            bottom: '100%',
            right: '8px',
            padding: '12px',
            borderRadius: 'var(--border-radius-lg)',
            display: 'flex',
            gap: '8px',
            zIndex: 10
          }}>
            {emojis.map(emoji => (
              <button 
                key={emoji} 
                onClick={() => handleEmojiClick(emoji)}
                style={{ fontSize: '20px', transition: 'transform 0.1s' }}
                className="emoji-hover-btn"
              >
                {emoji}
              </button>
            ))}
            <style dangerouslySetInnerHTML={{__html: `
              .emoji-hover-btn:hover {
                transform: scale(1.2);
              }
            `}} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatArea;
