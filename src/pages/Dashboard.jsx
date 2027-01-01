import React, { useState, useEffect } from 'react';
import Sidebar from '../components/sidebar/Sidebar';
import ChatArea from '../components/chat/ChatArea';
import UserProfilePanel from '../components/profile/UserProfilePanel';
import CallOverlay from '../components/calling/CallOverlay';
import { useChat } from '../context/ChatContext';
import { useSocket } from '../context/SocketContext';
import { IoCall } from 'react-icons/io5';

const Dashboard = () => {
  const [showProfile, setShowProfile] = useState(false);
  const { activeChat } = useChat();
  const { socket } = useSocket();

  // Call states
  const [callState, setCallState] = useState({
    active: false,
    isIncoming: false,
    accepted: false,
    caller: '',
    isVideo: false,
    signal: null,
    recipientId: '',
  });

  // Listen to incoming call sockets
  useEffect(() => {
    if (!socket) return;

    socket.on('incomingCall', ({ signal, from, name, type }) => {
      setCallState({
        active: true,
        isIncoming: true,
        accepted: false,
        caller: name,
        isVideo: type === 'video',
        signal,
        recipientId: from,
      });
    });

    socket.on('callEnded', () => {
      setCallState(prev => ({ ...prev, active: false, accepted: false }));
    });

    return () => {
      socket.off('incomingCall');
      socket.off('callEnded');
    };
  }, [socket]);

  const handleCallInitiate = (type) => {
    if (!activeChat || activeChat.chatType === 'group') return;
    
    setCallState({
      active: true,
      isIncoming: false,
      accepted: true, // Caller initiates, so accepted is true
      caller: activeChat.recipient.name,
      isVideo: type === 'video',
      signal: null,
      recipientId: activeChat.recipient._id,
    });
  };

  const handleAcceptCall = () => {
    setCallState(prev => ({
      ...prev,
      accepted: true,
    }));
  };

  const handleDeclineCall = () => {
    if (socket && callState.recipientId) {
      socket.emit('endCall', { to: callState.recipientId });
    }
    handleEndCall();
  };

  const handleEndCall = () => {
    setCallState({
      active: false,
      isIncoming: false,
      accepted: false,
      caller: '',
      isVideo: false,
      signal: null,
      recipientId: '',
    });
  };

  const toggleProfile = () => {
    setShowProfile(prev => !prev);
  };

  // Close profile panel if chat changes
  useEffect(() => {
    setShowProfile(false);
  }, [activeChat]);

  return (
    <div className={`app-layout ${showProfile && activeChat ? 'with-profile' : ''}`}>
      <Sidebar />
      
      <ChatArea 
        onToggleProfile={toggleProfile} 
        onCallInitiate={handleCallInitiate}
      />
      
      {showProfile && activeChat && (
        <UserProfilePanel onClose={() => setShowProfile(false)} />
      )}

      {/* Incoming Call Notification Pop-up Banner */}
      {callState.active && callState.isIncoming && !callState.accepted && (
        <div className="incoming-call-box animate-scale-up">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '15px' }}>{callState.caller}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Incoming {callState.isVideo ? 'Video' : 'Voice'} Call...
            </div>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              onClick={handleAcceptCall} 
              className="call-btn accept" 
              style={{ width: '40px', height: '40px', fontSize: '16px' }}
              title="Accept Call"
            >
              <IoCall />
            </button>
            <button 
              onClick={handleDeclineCall} 
              className="call-btn decline" 
              style={{ width: '40px', height: '40px', fontSize: '16px' }}
              title="Decline Call"
            >
              <IoCall style={{ transform: 'rotate(135deg)' }} />
            </button>
          </div>
        </div>
      )}

      {/* WebRTC calling active overlay screens */}
      {callState.active && callState.accepted && (
        <CallOverlay 
          callState={callState} 
          onEndCall={handleEndCall}
        />
      )}
    </div>
  );
};

export default Dashboard;
