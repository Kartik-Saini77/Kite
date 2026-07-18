/**
 * ScheduleForm — form for scheduling a new meeting.
 *
 * Features:
 * - Title (required), description, date-time, duration fields
 * - Client-side validation (title required, date must be in future)
 * - Loading state during submission
 * - Success state with meeting link and copy button
 * - Dark-themed inputs with focus ring animations
 */

"use client";

import { useState, type FormEvent } from "react";
import { createMeeting } from "@/api/meetings";
import { useUser } from "@/hooks/useUser";
import type { Meeting } from "@/types";

interface ScheduleFormProps {
  onSuccess?: (meeting: Meeting) => void;
  onCancel?: () => void;
}

const DURATION_OPTIONS = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "1 hour" },
  { value: 90, label: "1 hour 30 minutes" },
  { value: 120, label: "2 hours" },
];

export default function ScheduleForm({ onSuccess, onCancel }: ScheduleFormProps) {
  const { user } = useUser();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdMeeting, setCreatedMeeting] = useState<Meeting | null>(null);
  const [copied, setCopied] = useState(false);

  // Build a minimum datetime string for the input (current time + 1 minute)
  const [minDateTime] = useState(() => {
    const d = new Date(Date.now() + 60_000);
    // Format as YYYY-MM-DDTHH:MM for datetime-local
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Title is required";
    if (!dateTime) {
      next.dateTime = "Date & time is required";
    } else if (new Date(dateTime).getTime() <= Date.now()) {
      next.dateTime = "Date & time must be in the future";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const meeting = await createMeeting({
        title: title.trim(),
        description: description.trim() || undefined,
        meeting_type: "scheduled",
        scheduled_at: new Date(dateTime).toISOString(),
        duration_minutes: duration,
      }, user?.id || 1);
      setCreatedMeeting(meeting);
      onSuccess?.(meeting);
    } catch {
      setErrors({ form: "Failed to schedule meeting. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    if (!createdMeeting) return;
    try {
      await navigator.clipboard.writeText(createdMeeting.invite_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  // ---- Success State ----
  if (createdMeeting) {
    return (
      <div className="space-y-6">
        {/* Success icon */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7 text-emerald-400">
              <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.75-5.25Z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-zinc-100">Meeting Scheduled!</h3>
            <p className="mt-1 text-sm text-zinc-400">
              &ldquo;{createdMeeting.title}&rdquo; has been scheduled successfully.
            </p>
          </div>
        </div>

        {/* Meeting link */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Meeting Link
          </p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate text-sm text-blue-400">
              {createdMeeting.invite_link}
            </code>
            <button
              onClick={handleCopyLink}
              className="shrink-0 rounded-md border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
            >
              {copied ? (
                <span className="flex items-center gap-1 text-emerald-400">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                    <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                  </svg>
                  Copied
                </span>
              ) : (
                "Copy"
              )}
            </button>
          </div>
        </div>

        {/* Meeting ID */}
        <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Meeting ID
          </p>
          <p className="font-mono text-sm text-zinc-200">{createdMeeting.meeting_id}</p>
        </div>

        {/* Close button */}
        {onCancel && (
          <button
            onClick={onCancel}
            className="w-full rounded-lg bg-zinc-800 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-700 hover:text-zinc-100"
          >
            Done
          </button>
        )}
      </div>
    );
  }

  // ---- Form State ----
  const inputClass =
    "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition-all duration-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Global error */}
      {errors.form && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {errors.form}
        </div>
      )}

      {/* Title */}
      <div>
        <label htmlFor="schedule-title" className="mb-1.5 block text-sm font-medium text-zinc-300">
          Title <span className="text-red-400">*</span>
        </label>
        <input
          id="schedule-title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
          }}
          placeholder="e.g. Team standup"
          className={`${inputClass} ${errors.title ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""}`}
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-400">{errors.title}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="schedule-desc" className="mb-1.5 block text-sm font-medium text-zinc-300">
          Description <span className="text-zinc-600">(optional)</span>
        </label>
        <textarea
          id="schedule-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a description for participants..."
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </div>

      {/* Date & Time */}
      <div>
        <label htmlFor="schedule-datetime" className="mb-1.5 block text-sm font-medium text-zinc-300">
          Date &amp; Time <span className="text-red-400">*</span>
        </label>
        <input
          id="schedule-datetime"
          type="datetime-local"
          value={dateTime}
          min={minDateTime}
          onChange={(e) => {
            setDateTime(e.target.value);
            if (errors.dateTime) setErrors((prev) => ({ ...prev, dateTime: "" }));
          }}
          className={`${inputClass} ${errors.dateTime ? "border-red-500 focus:border-red-500 focus:ring-red-500/20" : ""}`}
        />
        {errors.dateTime && (
          <p className="mt-1 text-xs text-red-400">{errors.dateTime}</p>
        )}
      </div>

      {/* Duration */}
      <div>
        <label htmlFor="schedule-duration" className="mb-1.5 block text-sm font-medium text-zinc-300">
          Duration
        </label>
        <select
          id="schedule-duration"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className={inputClass}
        >
          {DURATION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Zm2 5.291A7.962 7.962 0 0 1 4 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647Z"
                />
              </svg>
              Scheduling...
            </>
          ) : (
            "Schedule Meeting"
          )}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
