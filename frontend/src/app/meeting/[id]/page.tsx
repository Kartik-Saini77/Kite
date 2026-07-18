"use client";

/**
 * Meeting Room page — the live video-conferencing view mimicking Zoom.
 *
 * Features a video placeholder, participant panel, meeting controls toolbar,
 * top info bar with duration timer, and host-level controls.
 */

import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { Participant, MeetingValidation } from "@/types";
import { validateMeeting, endMeeting } from "@/api/meetings";
import {
  joinMeeting,
  getParticipants,
  muteAll,
  toggleMute,
  removeParticipant,
} from "@/api/participants";
import { useUser } from "@/hooks/useUser";
import { useWebRTC } from "@/hooks/useWebRTC";

// ── Helper Component for Video Streams ──────────────────────────────────────

const VideoPlayer = ({ stream, isLocal, cameraOn }: { stream: MediaStream | null; isLocal?: boolean; cameraOn: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);
  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isLocal}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${cameraOn ? "opacity-100" : "opacity-0"}`}
    />
  );
};

// ─── Duration Timer ──────────────────────────────────────────────────────────

function useDurationTimer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const formatted = hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
    : `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return formatted;
}

// ─── Copy Helper ─────────────────────────────────────────────────────────────

function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  return { copied, copy };
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function MeetingRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: meetingId } = use(params);
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const duration = useDurationTimer();
  const { copied, copy } = useCopyToClipboard();
  const hasJoinedRef = useRef(false);

  // ── State ────────────────────────────────────────────────────────────────
  const [meetingInfo, setMeetingInfo] = useState<MeetingValidation | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [myParticipantId, setMyParticipantId] = useState<number | null>(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [showParticipants, setShowParticipants] = useState(false);
  const [ending, setEnding] = useState(false);

  // WebRTC Hook
  const { localStream, remoteStreams } = useWebRTC({
    meetingId,
    participantId: myParticipantId,
    isCameraOn,
    isMuted,
  });

  // ── Data fetching ────────────────────────────────────────────────────────
  useEffect(() => {
    if (userLoading) return;
    let cancelled = false;

    async function init() {
      try {
        const validation = await validateMeeting(meetingId);
        if (!validation.valid || !validation.meeting) {
          setError("This meeting does not exist or has already ended.");
          setLoading(false);
          return;
        }
        if (!cancelled) setMeetingInfo(validation.meeting);

        // Auto-join if directly navigated
        if (!hasJoinedRef.current) {
          hasJoinedRef.current = true;
          try {
            const guestName = localStorage.getItem("kite_guest_name");
            const res = await joinMeeting(meetingId, {
              display_name: user?.name || guestName || "Guest",
              user_id: user?.id || null,
            });
            setMyParticipantId(res.id);

            // Re-validate to get updated status in case the host just activated it
            const revalidation = await validateMeeting(meetingId);
            if (!cancelled && revalidation.valid && revalidation.meeting) {
              setMeetingInfo(revalidation.meeting);
            }
          } catch (err) {
            console.warn("Already joined or failed to join:", err);
          }
        }

        const parts = await getParticipants(meetingId);
        if (!cancelled) setParticipants(parts);
      } catch {
        if (!cancelled) setError("Failed to connect to meeting.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => { cancelled = true; };
  }, [meetingId, user, userLoading]);

  // Poll participants every 10s
  useEffect(() => {
    if (loading || error) return;
    const interval = setInterval(async () => {
      try {
        const validation = await validateMeeting(meetingId);
        if (!validation.valid || !validation.meeting) {
          router.push("/");
          return;
        }
        setMeetingInfo(validation.meeting);
        const parts = await getParticipants(meetingId);
        setParticipants(parts);
      } catch {
        /* silently ignore polling errors */
      }
    }, 10_000);
    return () => clearInterval(interval);
  }, [meetingId, loading, error, router]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleEndMeeting = async () => {
    setEnding(true);
    try {
      await endMeeting(meetingId);
      router.push("/");
    } catch {
      setEnding(false);
    }
  };

  const handleLeaveMeeting = async () => {
    setEnding(true);
    try {
      if (myParticipantId) {
        await removeParticipant(meetingId, myParticipantId);
      }
      router.push("/");
    } catch {
      setEnding(false);
    }
  };

  const handleMuteAll = async () => {
    try {
      await muteAll(meetingId);
      const parts = await getParticipants(meetingId);
      setParticipants(parts);
    } catch {
      /* silently ignore */
    }
  };

  const handleToggleMute = async (participantId: number) => {
    try {
      await toggleMute(meetingId, participantId);
      const parts = await getParticipants(meetingId);
      setParticipants(parts);
    } catch {
      /* silently ignore */
    }
  };

  const handleRemoveParticipant = async (participantId: number) => {
    try {
      await removeParticipant(meetingId, participantId);
      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
    } catch {
      /* silently ignore */
    }
  };

  // ── User initial ─────────────────────────────────────────────────────────
  const userInitial = user?.name?.charAt(0).toUpperCase() || "U";

  // ── Grid Layout Helper ──────────────────────────────────────────────────
  const participantCount = participants.length || 1;
  let gridClass = "grid-cols-1";
  if (participantCount === 2) gridClass = "sm:grid-cols-2";
  else if (participantCount === 3 || participantCount === 4) gridClass = "grid-cols-2";
  else if (participantCount > 4 && participantCount <= 9) gridClass = "grid-cols-2 sm:grid-cols-3";
  else if (participantCount > 9) gridClass = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4";

  // ── Loading state ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950">
        <div className="mb-4 h-10 w-10 animate-spin rounded-full border-2 border-zinc-700 border-t-blue-500" />
        <p className="animate-pulse text-sm text-zinc-400">
          Connecting to meeting...
        </p>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-zinc-950 p-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-8 w-8 text-red-400"
          >
            <path
              fillRule="evenodd"
              d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003ZM12 8.25a.75.75 0 0 1 .75.75v3.75a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <p className="text-center text-lg font-medium text-zinc-300">{error}</p>
        <button
          onClick={() => router.push("/")}
          className="mt-2 rounded-xl bg-blue-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-zinc-950">
      {/* ─── Top Bar ──────────────────────────────────────────────────────── */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-800/60 bg-zinc-900/50 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/40" />
          <h2 className="text-sm font-semibold text-zinc-200 truncate max-w-[200px] sm:max-w-none">
            {meetingInfo?.title || "Meeting"}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          {/* Meeting ID copy */}
          <button
            onClick={() => copy(meetingId)}
            className="flex items-center gap-1.5 rounded-lg bg-zinc-800/60 px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:bg-zinc-700/60 hover:text-zinc-300"
          >
            <span className="font-mono">{meetingId}</span>
            {copied ? (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-emerald-400">
                <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                <path d="M5.5 3.5A1.5 1.5 0 0 1 7 2h2.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V9.5A1.5 1.5 0 0 1 12 11V3.5H7A1.5 1.5 0 0 1 5.5 3.5Z" />
                <path d="M3.5 5.5A1.5 1.5 0 0 1 5 4h4.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V12.5A1.5 1.5 0 0 1 12 14H5a1.5 1.5 0 0 1-1.5-1.5v-7Z" />
              </svg>
            )}
          </button>

          {/* Duration */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-400">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
              <path fillRule="evenodd" d="M1 8a7 7 0 1 1 14 0A7 7 0 0 1 1 8Zm7.75-4.25a.75.75 0 0 0-1.5 0V8c0 .414.336.75.75.75h3.25a.75.75 0 0 0 0-1.5h-2.5v-3.5Z" clipRule="evenodd" />
            </svg>
            <span className="font-mono">{duration}</span>
          </div>
        </div>
      </div>

      {/* ─── Main Content ─────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {meetingInfo?.status === "scheduled" ? (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/15">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8 text-blue-400">
                <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12.75 6a.75.75 0 0 0-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 0 0 0-1.5h-3.75V6Z" clipRule="evenodd" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-zinc-100">Waiting for the host to start this meeting</h2>
            <p className="mt-2 text-sm text-zinc-400">The meeting will begin automatically once the host joins.</p>
          </div>
        ) : (
          <>
            {/* Video Area Grid */}
            <div className="relative flex flex-1 overflow-hidden bg-zinc-950 p-2 sm:p-4">
              <div className={`grid h-full w-full gap-2 sm:gap-4 ${gridClass} items-center justify-center auto-rows-fr`}>
                
                {participants.length === 0 ? (
                  // Fallback if participants array is empty (shouldn't happen once joined)
                  <div className="relative h-full w-full overflow-hidden rounded-2xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800/50 shadow-2xl">
                    <VideoPlayer stream={localStream} isLocal cameraOn={isCameraOn} />
                    {!isCameraOn && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-3xl font-bold text-white shadow-xl">
                          {userInitial}
                        </div>
                        <p className="text-sm font-medium text-zinc-400">Camera Off</p>
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-lg bg-black/50 px-3 py-1.5 backdrop-blur-sm">
                      {isMuted && (
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-red-400">
                          <path d="M3.28 2.22a.75.75 0 0 0-1.06 1.06L5.44 6.5H2.75a.75.75 0 0 0-.75.75v1.5c0 .414.336.75.75.75h2.69l3.81 3.81V9.56l1.97 1.97A3.744 3.744 0 0 1 8.75 13v1.25a.75.75 0 0 0 1.5 0V13a5.23 5.23 0 0 0 3.08-1.85l1.39 1.39a.75.75 0 1 0 1.06-1.06l-12.5-12.5Z" />
                        </svg>
                      )}
                      <span className="text-xs font-medium text-white">{user?.name || "You"}</span>
                    </div>
                  </div>
                ) : (
                  // Grid of all participants
                  participants.map((p) => {
                    const isMe = p.id === myParticipantId;
                    const displayInitial = p.display_name.charAt(0).toUpperCase();
                    // For local user, we use their local camera state. For remote, we mock it based on their DB is_video_on state.
                    const participantCameraOn = isMe ? isCameraOn : p.is_video_on;
                    const participantMuted = isMe ? isMuted : p.is_muted;

                    return (
                      <div key={p.id} className="relative h-full w-full overflow-hidden rounded-2xl border border-zinc-800/60 bg-zinc-900 shadow-xl max-h-[calc(100vh-12rem)] flex items-center justify-center">
                        <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

                        {/* Video */}
                        {isMe ? (
                          <VideoPlayer stream={localStream} isLocal cameraOn={participantCameraOn} />
                        ) : (
                          <VideoPlayer stream={remoteStreams[p.id] || null} cameraOn={participantCameraOn} />
                        )}

                        {/* Avatar (When Camera Off) */}
                        {!participantCameraOn && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 sm:gap-3 bg-zinc-900">
                            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-2xl sm:text-3xl font-bold text-white shadow-lg">
                              {displayInitial}
                            </div>
                          </div>
                        )}

                        {/* Name & Status Overlay */}
                        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 z-20 flex items-center gap-1.5 sm:gap-2 rounded-lg bg-black/60 px-2 py-1 sm:px-3 sm:py-1.5 backdrop-blur-md">
                          {participantMuted && (
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3 sm:h-3.5 w-3 sm:w-3.5 text-red-400">
                              <path fillRule="evenodd" d="M12 2.25c-1.127 0-2.046.829-2.224 1.916l-.213 1.28a.75.75 0 0 1-1.485-.246l.213-1.28A3.75 3.75 0 0 1 12 1.5a3.75 3.75 0 0 1 3.714 3.125.75.75 0 0 1-1.485.246l-.213-1.28A2.25 2.25 0 0 0 12 2.25Z" clipRule="evenodd" />
                              <path fillRule="evenodd" d="M3.193 3.193a.75.75 0 0 1 1.06 0l16.554 16.554a.75.75 0 1 1-1.06 1.06L16.273 17.33A8.995 8.995 0 0 1 12 19.5a8.966 8.966 0 0 1-5.961-2.274.75.75 0 0 1 1.02-1.096A7.472 7.472 0 0 0 12 18a7.485 7.485 0 0 0 3.197-.714L11.5 13.589v2.161a2.25 2.25 0 0 1-4.5 0v-4.5a.75.75 0 0 1 .159-.462l-3.966-3.966a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                            </svg>
                          )}
                          <span className="text-[10px] sm:text-xs font-medium text-white truncate max-w-[100px] sm:max-w-[150px]">
                            {p.display_name} {isMe && "(You)"}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

        {/* ─── Participants Panel ────────────────────────────────────────── */}
        {showParticipants && (
          <>
            {/* Mobile overlay backdrop */}
            <div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setShowParticipants(false)}
            />

            <aside className="fixed inset-y-0 right-0 z-50 flex h-full w-80 flex-col border-l border-zinc-800 bg-zinc-900 md:static md:z-auto">
              {/* Panel header */}
              <div className="flex h-14 items-center justify-between border-b border-zinc-800 px-4">
                <h3 className="text-sm font-semibold text-zinc-200">
                  Participants ({participants.length})
                </h3>
                <button
                  onClick={() => setShowParticipants(false)}
                  className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                    <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                  </svg>
                </button>
              </div>

              {/* Participant list */}
              <div className="flex-1 overflow-y-auto p-3">
                <div className="space-y-1">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-zinc-800/60"
                    >
                      {/* Avatar */}
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-semibold text-white">
                        {p.display_name.charAt(0).toUpperCase()}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-zinc-200">
                            {p.display_name}
                          </span>
                          {p.role === "host" && (
                            <span className="flex-shrink-0 rounded-md bg-blue-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-blue-400">
                              Host
                            </span>
                          )}
                          {p.role === "co-host" && (
                            <span className="flex-shrink-0 rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-400">
                              Co-host
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500">
                          {p.is_muted ? "Muted" : "Unmuted"}
                        </p>
                      </div>

                      {/* Host controls */}
                      {p.role !== "host" && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleToggleMute(p.id)}
                            title={p.is_muted ? "Unmute" : "Mute"}
                            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-700 hover:text-zinc-300"
                          >
                            {p.is_muted ? (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 text-red-400">
                                <path fillRule="evenodd" d="M12 2.25c-1.127 0-2.046.829-2.224 1.916l-.213 1.28a.75.75 0 0 1-1.485-.246l.213-1.28A3.75 3.75 0 0 1 12 1.5a3.75 3.75 0 0 1 3.714 3.125.75.75 0 0 1-1.485.246l-.213-1.28A2.25 2.25 0 0 0 12 2.25Z" clipRule="evenodd" />
                                <path fillRule="evenodd" d="M3.193 3.193a.75.75 0 0 1 1.06 0l16.554 16.554a.75.75 0 1 1-1.06 1.06L16.273 17.33A8.995 8.995 0 0 1 12 19.5a8.966 8.966 0 0 1-5.961-2.274.75.75 0 0 1 1.02-1.096A7.472 7.472 0 0 0 12 18a7.485 7.485 0 0 0 3.197-.714L11.5 13.589v2.161a2.25 2.25 0 0 1-4.5 0v-4.5a.75.75 0 0 1 .159-.462l-3.966-3.966a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
                                <path d="M8.25 4.5a3.75 3.75 0 1 1 7.5 0v8.25a3.75 3.75 0 1 1-7.5 0V4.5Z" />
                                <path d="M6 10.5a.75.75 0 0 1 .75.75v1.5a5.25 5.25 0 1 0 10.5 0v-1.5a.75.75 0 0 1 1.5 0v1.5a6.75 6.75 0 0 1-6 6.314v2.436h3.25a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5h3.25v-2.436A6.75 6.75 0 0 1 4.5 12.75v-1.5A.75.75 0 0 1 5.25 10.5Z" />
                              </svg>
                            )}
                          </button>
                          <button
                            onClick={() => handleRemoveParticipant(p.id)}
                            title="Remove"
                            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-red-500/15 hover:text-red-400"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {participants.length === 0 && (
                    <div className="py-8 text-center">
                      <p className="text-sm text-zinc-500">No participants yet</p>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </>
        )}
          </>
        )}
      </div>

      {/* ─── Bottom Controls Bar ──────────────────────────────────────────── */}
      <div className="flex min-h-20 flex-wrap items-center justify-center gap-2 border-t border-zinc-800/60 bg-zinc-900/80 p-4 backdrop-blur-sm sm:gap-3">
        {/* Mute / Unmute */}
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all duration-200 sm:px-4 ${
            isMuted
              ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
              : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          {isMuted ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
              <path fillRule="evenodd" d="M12 2.25c-1.127 0-2.046.829-2.224 1.916l-.213 1.28a.75.75 0 0 1-1.485-.246l.213-1.28A3.75 3.75 0 0 1 12 1.5a3.75 3.75 0 0 1 3.714 3.125.75.75 0 0 1-1.485.246l-.213-1.28A2.25 2.25 0 0 0 12 2.25Z" clipRule="evenodd" />
              <path fillRule="evenodd" d="M3.193 3.193a.75.75 0 0 1 1.06 0l16.554 16.554a.75.75 0 1 1-1.06 1.06L16.273 17.33A8.995 8.995 0 0 1 12 19.5a8.966 8.966 0 0 1-5.961-2.274.75.75 0 0 1 1.02-1.096A7.472 7.472 0 0 0 12 18a7.485 7.485 0 0 0 3.197-.714L11.5 13.589v2.161a2.25 2.25 0 0 1-4.5 0v-4.5a.75.75 0 0 1 .159-.462l-3.966-3.966a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
              <path d="M8.25 4.5a3.75 3.75 0 1 1 7.5 0v8.25a3.75 3.75 0 1 1-7.5 0V4.5Z" />
              <path d="M6 10.5a.75.75 0 0 1 .75.75v1.5a5.25 5.25 0 1 0 10.5 0v-1.5a.75.75 0 0 1 1.5 0v1.5a6.75 6.75 0 0 1-6 6.314v2.436h3.25a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5h3.25v-2.436A6.75 6.75 0 0 1 4.5 12.75v-1.5A.75.75 0 0 1 5.25 10.5Z" />
            </svg>
          )}
          <span className="text-[10px] font-medium">
            {isMuted ? "Unmute" : "Mute"}
          </span>
        </button>

        {/* Camera */}
        <button
          onClick={() => setIsCameraOn(!isCameraOn)}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all duration-200 sm:px-4 ${
            !isCameraOn
              ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
              : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          {isCameraOn ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
              <path d="M4.5 4.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h8.25a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3H4.5ZM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06Z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
              <path d="M3.53 2.47a.75.75 0 0 0-1.06 1.06l18 18a.75.75 0 1 0 1.06-1.06l-18-18ZM22.5 17.69c0 .97-.747 1.531-1.408 1.217L17.13 16.57l-1.34-1.34 4.712-4.712 1.997 1.998v5.174ZM4.5 4.5l-.177.177A3 3 0 0 0 1.5 7.5v9a3 3 0 0 0 3 3h8.25a3 3 0 0 0 2.823-1.993L4.5 6.407V4.5Z" />
            </svg>
          )}
          <span className="text-[10px] font-medium">
            {isCameraOn ? "Stop Video" : "Start Video"}
          </span>
        </button>

        {/* Divider */}
        <div className="mx-1 hidden h-10 w-px bg-zinc-800 sm:block" />

        {/* Participants toggle */}
        <button
          onClick={() => setShowParticipants(!showParticipants)}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all duration-200 sm:px-4 ${
            showParticipants
              ? "bg-blue-500/15 text-blue-400"
              : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
            <path fillRule="evenodd" d="M8.25 6.75a3.75 3.75 0 1 1 7.5 0 3.75 3.75 0 0 1-7.5 0ZM15.75 9.75a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM2.25 9.75a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM6.31 15.117A6.745 6.745 0 0 1 12 12a6.745 6.745 0 0 1 6.709 7.498.75.75 0 0 1-.372.568A12.696 12.696 0 0 1 12 21.75c-2.305 0-4.47-.612-6.337-1.684a.75.75 0 0 1-.372-.568 6.787 6.787 0 0 1 1.019-4.38Z" clipRule="evenodd" />
            <path d="M5.082 14.254a8.287 8.287 0 0 0-1.308 5.135 9.687 9.687 0 0 1-1.764-.44l-.115-.04a.563.563 0 0 1-.373-.487l-.01-.121a3.75 3.75 0 0 1 3.57-4.047ZM20.226 19.389a8.287 8.287 0 0 0-1.308-5.135 3.75 3.75 0 0 1 3.57 4.047l-.01.121a.563.563 0 0 1-.373.486l-.115.04c-.567.2-1.156.349-1.764.441Z" />
          </svg>
          <span className="text-[10px] font-medium">Participants</span>
        </button>

        {/* Mute All */}
        <button
          onClick={handleMuteAll}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-zinc-300 transition-all duration-200 hover:bg-zinc-800 hover:text-white sm:px-4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
            <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06ZM17.78 9.22a.75.75 0 1 0-1.06 1.06L18.44 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06l1.72-1.72 1.72 1.72a.75.75 0 1 0 1.06-1.06L20.56 12l1.72-1.72a.75.75 0 1 0-1.06-1.06l-1.72 1.72-1.72-1.72Z" />
          </svg>
          <span className="text-[10px] font-medium">Mute All</span>
        </button>

        {/* Fullscreen */}
        <button
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().catch(() => {});
            } else if (document.exitFullscreen) {
              document.exitFullscreen();
            }
          }}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-zinc-300 transition-all duration-200 hover:bg-zinc-800 hover:text-white sm:px-4"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 sm:h-6 sm:w-6">
            <path fillRule="evenodd" d="M3.75 5.25a.75.75 0 0 1 .75-.75h4.5a.75.75 0 0 1 0 1.5H5.25v3.75a.75.75 0 0 1-1.5 0v-4.5ZM19.5 5.25a.75.75 0 0 0-.75-.75h-4.5a.75.75 0 0 0 0 1.5h3.75v3.75a.75.75 0 0 0 1.5 0v-4.5ZM3.75 18.75a.75.75 0 0 0 .75.75h4.5a.75.75 0 0 0 0-1.5H5.25v-3.75a.75.75 0 0 0-1.5 0v4.5ZM19.5 18.75a.75.75 0 0 1-.75.75h-4.5a.75.75 0 0 1 0-1.5h3.75v-3.75a.75.75 0 0 1 1.5 0v4.5Z" clipRule="evenodd" />
          </svg>
          <span className="text-[10px] font-medium">Fullscreen</span>
        </button>

        {/* Divider */}
        <div className="mx-1 hidden h-10 w-px bg-zinc-800 sm:block" />

        {/* Leave / End Meeting */}
        {user?.id === meetingInfo?.host_id ? (
          <button
            onClick={handleEndMeeting}
            disabled={ending}
            className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-500/25 transition-all duration-200 hover:bg-red-600 disabled:opacity-50 sm:px-5"
          >
            {ending ? (
              <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M1.5 4.5a3 3 0 0 1 3-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 0 1-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 0 0 6.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 0 1 1.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 0 1-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5Z" clipRule="evenodd" />
              </svg>
            )}
            <span className="hidden sm:inline">End for All</span>
          </button>
        ) : (
          <button
            onClick={handleLeaveMeeting}
            disabled={ending}
            className="flex items-center gap-2 rounded-xl bg-red-500/15 px-4 py-2.5 text-sm font-semibold text-red-500 shadow-lg transition-all duration-200 hover:bg-red-500 hover:text-white disabled:opacity-50 sm:px-5"
          >
            {ending ? (
              <svg className="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path fillRule="evenodd" d="M16.5 2.25a.75.75 0 0 1 .75.75v18a.75.75 0 0 1-1.5 0V15H7.16l2.72 2.72a.75.75 0 1 1-1.06 1.06l-4-4a.75.75 0 0 1 0-1.06l4-4a.75.75 0 0 1 1.06 1.06L7.16 13.5h8.59V3a.75.75 0 0 1 .75-.75Z" clipRule="evenodd" />
              </svg>
            )}
            <span className="hidden sm:inline">Leave</span>
          </button>
        )}
      </div>
    </div>
  );
}
