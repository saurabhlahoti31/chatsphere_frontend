import React, { useEffect, useRef, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../api';
import { IoCall, IoMic, IoMicOff, IoVideocam, IoVideocamOff } from 'react-icons/io5';

const CallOverlay = ({ callState, pendingCandidates, onEndCall }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  const userId = user?._id;
  const userName = user?.name;
  
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('Connecting…');
  const localStreamRef = useRef(null);
  const onEndCallRef = useRef(onEndCall);

  const { isIncoming, caller, isVideo, active, recipientId, signal } = callState;

  // Sync onEndCall prop to ref to avoid stale closures
  useEffect(() => {
    onEndCallRef.current = onEndCall;
  }, [onEndCall]);

  // Sync local stream to local video element
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  // Attach incoming media to the video or audio element
  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    if (!active || !socket || !userId) return;

    let cancelled = false;
    let pc;
    let canSendCandidates = false;
    let hasConnected = false;
    let relayAvailable = false;
    let connectionTimer;
    const iceRequest = new AbortController();
    const iceServersRequest = api.get('/auth/ice-servers', { signal: iceRequest.signal, timeout: 5000 })
      .then(({ data }) => data.iceServers)
      .catch(() => null);
    const incomingCandidates = [];
    const outgoingCandidates = [];

    const fail = message => {
      clearTimeout(connectionTimer);
      if (!cancelled) setConnectionStatus(message);
    };

    const connectionFailure = () => fail(relayAvailable
      ? 'Could not connect the call. End the call and try again.'
      : 'Could not connect directly. Try another network or ask the administrator to enable a call relay.');

    const addCandidate = async candidate => {
      try {
        await pc.addIceCandidate(candidate);
      } catch (error) {
        if (!cancelled) console.error('Could not add ICE candidate:', error);
      }
    };

    const setRemoteDescription = async description => {
      await pc.setRemoteDescription(description);
      for (const candidate of incomingCandidates.splice(0)) {
        if (cancelled) return;
        await addCandidate(candidate);
      }
    };

    const receivedCandidate = candidate => {
      if (pc?.remoteDescription) void addCandidate(candidate);
      else incomingCandidates.push(candidate);
    };

    const receivedAnswer = async answer => {
      if (isIncoming || !pc || pc.signalingState !== 'have-local-offer') return;
      try {
        await setRemoteDescription(answer);
      } catch {
        fail('Could not connect the call. End the call and try again.');
      }
    };

    const sendCandidate = candidate => socket.emit('iceCandidate', { to: recipientId, candidate });
    socket.on('callAccepted', receivedAnswer);

    const startCall = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: isVideo ? {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 24, max: 30 },
          } : false,
        });
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        localStreamRef.current = stream;
        setLocalStream(stream);
        const configuredServers = await iceServersRequest;
        if (cancelled) return;
        relayAvailable = configuredServers?.some(server => server.credential) ?? false;
        pc = new RTCPeerConnection({
          iceServers: configuredServers ?? [{ urls: 'stun:stun.l.google.com:19302' }],
        });
        incomingCandidates.push(...(pendingCandidates.current ?? []));
        pendingCandidates.current = null;
        socket.on('iceCandidate', receivedCandidate);
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        pc.ontrack = ({ streams }) => {
          if (streams[0]) setRemoteStream(streams[0]);
        };
        pc.onicecandidate = ({ candidate }) => {
          if (!candidate || cancelled) return;
          if (canSendCandidates) sendCandidate(candidate);
          else outgoingCandidates.push(candidate);
        };
        pc.onconnectionstatechange = () => {
          if (cancelled) return;
          if (pc.connectionState === 'connected') {
            hasConnected = true;
            clearTimeout(connectionTimer);
            setConnectionStatus('Connected');
          } else if (pc.connectionState === 'disconnected') {
            setConnectionStatus(hasConnected ? 'Reconnecting…' : 'Connecting…');
          } else if (pc.connectionState === 'failed') {
            connectionFailure();
          }
        };

        if (isIncoming) await setRemoteDescription(signal);
        if (cancelled) return;
        await pc.setLocalDescription();
        if (cancelled) return;

        if (isIncoming) {
          socket.emit('answerCall', { to: recipientId, signal: pc.localDescription });
        } else {
          socket.emit('callUser', {
            userToCall: recipientId,
            signalData: pc.localDescription,
            from: userId,
            name: userName,
            type: isVideo ? 'video' : 'voice',
          });
        }
        canSendCandidates = true;
        outgoingCandidates.forEach(sendCandidate);
        if (!hasConnected) connectionTimer = setTimeout(connectionFailure, 45000);
      } catch (error) {
        if (cancelled) return;
        if (error.name === 'NotAllowedError') {
          fail(isVideo ? 'Allow camera and microphone access to call.' : 'Allow microphone access to call.');
        } else if (error.name === 'NotFoundError' || error.name === 'NotReadableError') {
          fail(isVideo ? 'Camera or microphone unavailable.' : 'Microphone unavailable.');
        } else {
          console.error('Could not start call:', error);
          fail('Could not start the call. End the call and try again.');
        }
      }
    };

    void startCall();
    return () => {
      cancelled = true;
      iceRequest.abort();
      clearTimeout(connectionTimer);
      socket.off('callAccepted', receivedAnswer);
      socket.off('iceCandidate', receivedCandidate);
      pc?.close();
      localStreamRef.current?.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    };
  }, [active, socket, userId, userName, isIncoming, isVideo, recipientId, signal, pendingCandidates]);

  const handleDecline = () => {
    socket?.emit('endCall', { to: recipientId });
    onEndCallRef.current?.();
  };

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  if (!active) return null;

  return (
    <div className="call-overlay animate-fade-in">
      <div className="call-heading">
        <h2>{isVideo ? 'Video Call' : 'Voice Call'}</h2>
        <p role="status">
          {connectionStatus === 'Connected' ? `Connected with ${caller || 'recipient'}` : connectionStatus}
        </p>
      </div>

      <div className={`call-container${isVideo ? ' call-container--video' : ''}`}>
        {isVideo && remoteStream ? (
          <div className="video-box call-remote-video">
            <video ref={remoteVideoRef} autoPlay playsInline />
            <div className="video-label">{caller || 'Recipient'}</div>
          </div>
        ) : (
          <div className="video-box call-placeholder">
            {!isVideo && remoteStream && <audio ref={remoteVideoRef} autoPlay />}
            <div className="avatar call-avatar" aria-hidden="true">
              {caller ? caller[0] : '?'}
            </div>
            <p>{caller || 'Recipient'}</p>
          </div>
        )}

        {isVideo && (
          <div className="video-box call-local-video">
            <video ref={localVideoRef} autoPlay playsInline muted />
            <div className="video-label">You{isVideoOff && ' · Camera off'}</div>
          </div>
        )}
      </div>

      {/* Control Buttons */}
      <div className="call-controls">
        <button onClick={toggleMute} className="call-btn" title="Mute microphone" aria-label="Mute microphone" aria-pressed={isMuted}>
          {isMuted ? <IoMicOff /> : <IoMic />}
        </button>
        {isVideo && (
          <button onClick={toggleVideo} className="call-btn" title="Turn off camera" aria-label="Turn off camera" aria-pressed={isVideoOff}>
            {isVideoOff ? <IoVideocamOff /> : <IoVideocam />}
          </button>
        )}
        <button onClick={handleDecline} className="call-btn decline" title="End Call" aria-label="End call">
          <IoCall />
        </button>
      </div>
    </div>
  );
};

export default CallOverlay;
