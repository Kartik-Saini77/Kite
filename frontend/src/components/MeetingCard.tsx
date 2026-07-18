/**
 * MeetingCard — displays a meeting in upcoming or recent lists.
 *
 * Features:
 * - Formatted meeting ID, date/time, duration, participant count
 * - "Start" and "Copy Link" actions for upcoming meetings
 * - Duration badge + faded style for recent meetings
 * - Meeting type badge (instant / scheduled)
 * - Relative time display for recent meetings
 * - Hover border glow effect
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import type { Meeting } from "@/types";
import { useUser } from "@/hooks/useUser";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatMeetingId(id: string): string {
  // Format as XXX-XXXX-XXX if the id is long enough
  const cleaned = id.replace(/\D/g, "");
  if (cleaned.length >= 10) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7, 10)}`;
  }
  return id;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function relativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffMs = now - then;
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);

  if (seconds < 60) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (weeks === 1) return "1 week ago";
  return `${weeks} weeks ago`;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface MeetingCardProps {
  meeting: Meeting;
  variant: "upcoming" | "recent";
}

export default function MeetingCard({ meeting, variant }: MeetingCardProps) {
  const { user } = useUser();
  const [copied, setCopied] = useState(false);

  const isUpcoming = variant === "upcoming";
  const isHost = user?.id === meeting.host_id;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(meeting.invite_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: ignore
    }
  };

  const displayDate = isUpcoming
    ? meeting.scheduled_at
      ? formatDateTime(meeting.scheduled_at)
      : formatDateTime(meeting.created_at)
    : meeting.ended_at
      ? relativeTime(meeting.ended_at)
      : relativeTime(meeting.created_at);

  return (
    <div
      className={`group relative rounded-xl border bg-zinc-900 p-4 transition-all duration-200 hover:shadow-lg ${
        isUpcoming
          ? "border-zinc-800 hover:border-blue-500/30 hover:shadow-blue-500/5"
          : "border-zinc-800/60 opacity-80 hover:border-zinc-700 hover:opacity-100 hover:shadow-zinc-800/20"
      }`}
    >
      {/* Top row — title + badge */}
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3
          className={`text-sm font-semibold leading-snug ${
            isUpcoming ? "text-zinc-100" : "text-zinc-300"
          }`}
        >
          {meeting.title}
        </h3>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            meeting.meeting_type === "instant"
              ? "bg-orange-500/15 text-orange-400"
              : "bg-blue-500/15 text-blue-400"
          }`}
        >
          {meeting.meeting_type}
        </span>
      </div>

      {/* Meeting ID */}
      <p className="mb-3 font-mono text-xs text-zinc-500">
        ID: {formatMeetingId(meeting.meeting_id)}
      </p>

      {/* Meta row */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
        {/* Date / relative time */}
        <span className="flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-zinc-500">
            <path fillRule="evenodd" d="M4 1.75a.75.75 0 0 1 1.5 0V3h5V1.75a.75.75 0 0 1 1.5 0V3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2V1.75ZM4.5 7a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7Z" clipRule="evenodd" />
          </svg>
          {displayDate}
        </span>

        {/* Duration */}
        <span className="flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-zinc-500">
            <path fillRule="evenodd" d="M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14Zm.75-10.25a.75.75 0 0 0-1.5 0v3.5c0 .414.336.75.75.75h2.5a.75.75 0 0 0 0-1.5H8.75v-2.75Z" clipRule="evenodd" />
          </svg>
          {formatDuration(meeting.duration_minutes)}
        </span>

        {/* Participants */}
        <span className="flex items-center gap-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-zinc-500">
            <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12.735 14c.618 0 1.093-.561.872-1.139a6.002 6.002 0 0 0-11.215 0c-.22.578.254 1.139.872 1.139h9.47Z" />
          </svg>
          {meeting.participants.length} participant{meeting.participants.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Actions */}
      {isUpcoming ? (
        <div className="flex items-center gap-2">
          <Link
            href={`/meeting/${meeting.meeting_id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M3 3.732a1.5 1.5 0 0 1 2.305-1.265l6.706 4.267a1.5 1.5 0 0 1 0 2.531l-6.706 4.268A1.5 1.5 0 0 1 3 12.267V3.732Z" />
            </svg>
            {isHost ? "Start" : "Join"}
          </Link>
          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            {copied ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 text-emerald-400">
                  <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                  <path d="M5.5 3.5A1.5 1.5 0 0 1 7 2h2.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 1 .439 1.061V9.5A1.5 1.5 0 0 1 12 11V8.621a3 3 0 0 0-.879-2.121L9 4.379A3 3 0 0 0 6.879 3.5H5.5Z" />
                  <path d="M4 5a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 4 14h5a1.5 1.5 0 0 0 1.5-1.5V8.621a1.5 1.5 0 0 0-.44-1.06L7.94 5.439A1.5 1.5 0 0 0 6.878 5H4Z" />
                </svg>
                Copy Link
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
            {formatDuration(meeting.duration_minutes)}
          </span>
          <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-[11px] font-medium text-zinc-400">
            {meeting.participants.length} participant{meeting.participants.length !== 1 ? "s" : ""}
          </span>
        </div>
      )}
    </div>
  );
}
