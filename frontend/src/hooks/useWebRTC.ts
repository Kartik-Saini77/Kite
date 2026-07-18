import { useEffect, useRef, useState, useCallback } from "react";

interface UseWebRTCProps {
  meetingId: string;
  participantId: number | null;
  isCameraOn: boolean;
  isMuted: boolean;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC({ meetingId, participantId, isCameraOn, isMuted }: UseWebRTCProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  
  const peersRef = useRef<Record<string, RTCPeerConnection>>({});
  const wsRef = useRef<WebSocket | null>(null);

  const createPeer = useCallback((targetId: string, stream: MediaStream) => {
    const peer = new RTCPeerConnection(ICE_SERVERS);
    
    // Add local tracks to the peer connection
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));

    // Handle ICE candidates
    peer.onicecandidate = (event) => {
      if (event.candidate && wsRef.current) {
        wsRef.current.send(
          JSON.stringify({
            type: "ice-candidate",
            target_id: targetId,
            candidate: event.candidate,
          })
        );
      }
    };

    // Handle incoming remote media streams
    peer.ontrack = (event) => {
      setRemoteStreams((prev) => ({
        ...prev,
        [targetId]: event.streams[0],
      }));
    };

    peersRef.current[targetId] = peer;
    return peer;
  }, []);

  // 1. Initialize local media stream
  useEffect(() => {
    if (!participantId) return;

    let stream: MediaStream | null = null;
    let isSubscribed = true;

    const initMedia = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (isSubscribed) {
          setLocalStream(stream);
        } else {
          // If unmounted while fetching
          stream.getTracks().forEach(t => t.stop());
        }
      } catch (err) {
        console.error("Error accessing media devices.", err);
      }
    };

    initMedia();

    return () => {
      isSubscribed = false;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [participantId]);

  // 2. Manage Track States based on UI toggles (Mute/Video)
  useEffect(() => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isCameraOn;
      });
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !isMuted;
      });
    }
  }, [localStream, isCameraOn, isMuted]);

  // 3. Initialize WebSocket and Signaling
  useEffect(() => {
    if (!localStream || !participantId) return;

    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    let wsUrl = "";
    if (backendUrl) {
      const wsBase = backendUrl.replace(/^http/, "ws");
      wsUrl = `${wsBase}/api/v1/ws/meeting/${meetingId}?participant_id=${participantId}`;
    } else if (typeof window !== "undefined") {
      wsUrl = `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/api/v1/ws/meeting/${meetingId}?participant_id=${participantId}`;
    }
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        const senderId = msg.sender_id;

        if (msg.type === "user-joined") {
          // A new user joined, create an offer and send it to them
          const peer = createPeer(senderId, localStream);
          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);
          ws.send(
            JSON.stringify({
              type: "offer",
              target_id: senderId,
              offer: offer,
            })
          );
        } else if (msg.type === "offer") {
          // Received an offer, create an answer
          const peer = createPeer(senderId, localStream);
          await peer.setRemoteDescription(new RTCSessionDescription(msg.offer));
          const answer = await peer.createAnswer();
          await peer.setLocalDescription(answer);
          ws.send(
            JSON.stringify({
              type: "answer",
              target_id: senderId,
              answer: answer,
            })
          );
        } else if (msg.type === "answer") {
          // Received an answer, set remote description
          const peer = peersRef.current[senderId];
          if (peer) {
            await peer.setRemoteDescription(new RTCSessionDescription(msg.answer));
          }
        } else if (msg.type === "ice-candidate") {
          // Received an ICE candidate
          const peer = peersRef.current[senderId];
          if (peer) {
            await peer.addIceCandidate(new RTCIceCandidate(msg.candidate));
          }
        } else if (msg.type === "user-left") {
          // User left, clean up their peer connection
          const peer = peersRef.current[senderId];
          if (peer) {
            peer.close();
            delete peersRef.current[senderId];
          }
          setRemoteStreams((prev) => {
            const next = { ...prev };
            delete next[senderId];
            return next;
          });
        }
      } catch (err) {
        console.error("WebSocket message parsing or WebRTC error", err);
      }
    };

    return () => {
      ws.close();
      Object.values(peersRef.current).forEach((peer) => peer.close());
      peersRef.current = {};
      setRemoteStreams({});
    };
  }, [localStream, meetingId, participantId, createPeer]);

  return { localStream, remoteStreams };
}
