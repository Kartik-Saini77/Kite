"use client";

/**
 * Dashboard page — the main landing view for Kite.
 *
 * Displays a live clock, greeting, action buttons, and lists of upcoming
 * and recent meetings, closely mimicking Zoom's home dashboard.
 */

import { useEffect, useState } from "react";

import { useMeetings } from "@/hooks/useMeetings";
import { useUser } from "@/hooks/useUser";
import ActionButtons from "@/components/ActionButtons";
import MeetingCard from "@/components/MeetingCard";

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

function SkeletonList() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-20 animate-pulse rounded-xl bg-zinc-800/60"
        />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const { upcoming, recent, loading, error, refresh } = useMeetings(user?.id);
  const [now, setNow] = useState<Date | null>(null);

  // Update the clock every minute
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-8 p-6 lg:p-10">
      {/* Top section: Greeting + Clock */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100 sm:text-3xl">
            {getGreeting()}
            {user ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Welcome back to Kite. Here&apos;s your meeting overview.
          </p>
        </div>

        <div className="text-right">
          <p className="text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl">
            {now ? formatTime(now) : "--:--"}
          </p>
          <p className="mt-0.5 text-sm text-zinc-500">{now ? formatDate(now) : "Loading..."}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <ActionButtons />

      {/* Error banner */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-5 w-5 flex-shrink-0"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
          <button
            onClick={refresh}
            className="ml-auto text-xs font-medium text-red-300 underline underline-offset-2 hover:text-red-200"
          >
            Retry
          </button>
        </div>
      )}

      {/* Meeting Sections */}
      <div id="meetings" className="grid gap-8 lg:grid-cols-2">
        {/* Upcoming Meetings */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5 text-blue-400"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z"
                clipRule="evenodd"
              />
            </svg>
            <h2 className="text-lg font-semibold text-zinc-200">
              Upcoming Meetings
            </h2>
          </div>

          {loading ? (
            <SkeletonList />
          ) : upcoming.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 py-12 text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="mb-3 h-10 w-10 text-zinc-600"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"
                />
              </svg>
              <p className="text-sm font-medium text-zinc-500">
                No upcoming meetings
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Schedule a meeting to see it here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} variant="upcoming" />
              ))}
            </div>
          )}
        </section>

        {/* Recent Meetings */}
        <section>
          <div className="mb-4 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5 text-zinc-400"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z"
                clipRule="evenodd"
              />
            </svg>
            <h2 className="text-lg font-semibold text-zinc-200">
              Recent Meetings
            </h2>
          </div>

          {loading ? (
            <SkeletonList />
          ) : recent.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 py-12 text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="mb-3 h-10 w-10 text-zinc-600"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z"
                />
              </svg>
              <p className="text-sm font-medium text-zinc-500">
                No recent meetings
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Your past meetings will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recent.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} variant="recent" />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
