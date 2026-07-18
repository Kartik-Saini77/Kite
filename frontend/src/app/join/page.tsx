"use client";

/**
 * Join Meeting page — allows users to join a meeting by entering
 * a meeting ID and display name, similar to Zoom's join flow.
 */

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useUser } from "@/hooks/useUser";
import { validateMeeting } from "@/api/meetings";

function formatMeetingId(value: string): string {
  const digits = value.replace(/[^a-zA-Z0-9]/g, "");
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 10)}`;
}

function stripDashes(value: string): string {
  return value.replace(/-/g, "");
}

function JoinMeetingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();

  const [meetingId, setMeetingId] = useState(() => {
    const id = searchParams.get("id");
    return id ? formatMeetingId(id) : "";
  });
  const [displayName, setDisplayName] = useState(() => user?.name || "");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const handleMeetingIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^a-zA-Z0-9-]/g, "");
    setMeetingId(formatMeetingId(stripDashes(raw)));
    setError(null);
  };

  const canJoin = stripDashes(meetingId).length === 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canJoin) return;

    setJoining(true);
    setError(null);

    try {
      const formattedId = meetingId; // already formatted with 3-4-3 dashes

      // Step 1: Validate meeting
      const validation = await validateMeeting(formattedId);
      if (!validation.valid) {
        setError(validation.detail || "Meeting not found or has ended.");
        setJoining(false);
        return;
      }

      // Step 2: Save guest name if needed
      if (!user) {
        localStorage.setItem("kite_guest_name", displayName.trim() || "Guest");
      }

      // Step 3: Redirect to meeting room
      router.push(`/meeting/${formattedId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to join meeting. Please try again."
      );
      setJoining(false);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-8 shadow-2xl shadow-black/40 backdrop-blur-sm">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-7 w-7 text-blue-400"
              >
                <path
                  fillRule="evenodd"
                  d="M7.5 3.75A1.5 1.5 0 0 0 6 5.25v13.5A1.5 1.5 0 0 0 7.5 20.25h6a1.5 1.5 0 0 0 1.5-1.5V15a.75.75 0 0 1 1.5 0v3.75a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V5.25a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3V9A.75.75 0 0 1 15 9V5.25a1.5 1.5 0 0 0-1.5-1.5h-6Zm5.03 4.72a.75.75 0 0 1 0 1.06l-1.72 1.72h10.94a.75.75 0 0 1 0 1.5H10.81l1.72 1.72a.75.75 0 1 1-1.06 1.06l-3-3a.75.75 0 0 1 0-1.06l3-3a.75.75 0 0 1 1.06 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-zinc-100">Join a Meeting</h1>
            <p className="mt-2 text-sm text-zinc-500">
              Enter the meeting ID provided by the host
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Meeting ID */}
            <div>
              <label
                htmlFor="meeting-id"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Meeting ID
              </label>
              <input
                id="meeting-id"
                type="text"
                value={meetingId}
                onChange={handleMeetingIdChange}
                placeholder="Enter meeting ID"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-3 text-base text-zinc-100 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20"
                autoComplete="off"
              />
            </div>

            {/* Display Name */}
            <div>
              <label
                htmlFor="display-name"
                className="mb-1.5 block text-sm font-medium text-zinc-300"
              >
                Display Name
              </label>
              <input
                id="display-name"
                type="text"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setError(null);
                }}
                placeholder="Your name"
                className="w-full rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-3 text-base text-zinc-100 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-400">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4 flex-shrink-0"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={!canJoin || joining}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-3 text-base font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:bg-blue-600 hover:shadow-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {joining ? (
                <>
                  <svg
                    className="h-5 w-5 animate-spin"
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
                      d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
                    />
                  </svg>
                  Joining...
                </>
              ) : (
                "Join"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-blue-500" />
        </div>
      }
    >
      <JoinMeetingForm />
    </Suspense>
  );
}
