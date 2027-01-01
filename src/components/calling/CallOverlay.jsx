import React, { useEffect, useRef, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { IoCall, IoMic, IoMicOff, IoVideocam, IoVideocamOff } from 'react-icons/io5';

const CallOverlay = ({ callState, onEndCall }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const onEndCallRef = useRef(onEndCall);
  const iceCandidatesQueue = useRef([]);
  const remoteDescriptionSetRef = useRef(false);

  const { isIncoming, caller, isVideo, active, recipientId } = callState;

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

  // Sync remote stream to remote video element
  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  // Set up local media stream & signaling
  useEffect(() => {
    if (!active) return;

    const startMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: isVideo,
          audio: true,
        });
        setLocalStream(stream);
        localStreamRef.current = stream;

        // Initialize Peer Connection
        const pc = new RTCPeerConnection({
          iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
        });

        peerConnectionRef.current = pc;

        // Add local tracks
        stream.getTracks().forEach(track => {
          pc.addTrack(track, stream);
        });

        // Set remote tracks listener
        pc.ontrack = (event) => {
          if (event.streams && event.streams[0]) {
            setRemoteStream(event.streams[0]);
          }
        };

        // ICE candidate handler
        pc.onicecandidate = (event) => {
          if (event.candidate && recipientId) {
            socket.emit('iceCandidate', { to: recipientId, candidate: event.candidate });
          }
        };

        // If initiating a call, create and send offer
        if (!isIncoming) {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socket.emit('callUser', {
            userToCall: recipientId,
            signalData: offer,
            from: user._id,
            name: user.name,
            type: isVideo ? 'video' : 'voice'
          });
        } else if (callState.signal) {
          // If callee: set remote description and send answer immediately
          await pc.setRemoteDescription(new RTCSessionDescription(callState.signal));
          remoteDescriptionSetRef.current = true;
          
          // Process queued candidates
          while (iceCandidatesQueue.current.length > 0) {
            const candidate = iceCandidatesQueue.current.shift();
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (e) {
              console.error('Error adding queued ice candidate:', e.message);
            }
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('answerCall', { to: recipientId, signal: answer });
        }
      } catch (err) {
        console.error('Failed to get media devices:', err.message);
      }
    };

    startMedia();

    // Listeners for incoming signalling answers / ICE candidates
    socket.on('callAccepted', async (signal) => {
      const pc = peerConnectionRef.current;
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
          remoteDescriptionSetRef.current = true;
          
          // Process queued candidates
          while (iceCandidatesQueue.current.length > 0) {
            const candidate = iceCandidatesQueue.current.shift();
            try {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (e) {
              console.error('Error adding queued ice candidate:', e.message);
            }
          }
        } catch (err) {
          console.error('Failed to set remote description on callAccepted:', err.message);
        }
      }
    });

    socket.on('iceCandidate', async (candidate) => {
      const pc = peerConnectionRef.current;
      if (pc) {
        if (remoteDescriptionSetRef.current) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
            console.error('Error adding received ice candidate:', e.message);
          }
        } else {
          iceCandidatesQueue.current.push(candidate);
        }
      }
    });

    socket.on('callEnded', () => {
      cleanup();
      onEndCallRef.current?.();
    });

    return () => {
      cleanup();
    };
  }, [active]);

  const cleanup = () => {
    socket.off('callAccepted');
    socket.off('iceCandidate');
    socket.off('callEnded');

    const currentStream = localStreamRef.current;
    if (currentStream) {
      currentStream.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    remoteDescriptionSetRef.current = false;
    iceCandidatesQueue.current = [];
  };

  const handleDecline = () => {
    socket.emit('endCall', { to: recipientId });
    cleanup();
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
          {remoteStream ? `Connected with ${caller || 'recipient'}` : 'Connecting…'}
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
