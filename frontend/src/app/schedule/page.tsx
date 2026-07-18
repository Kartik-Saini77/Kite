"use client";

/**
 * Schedule Meeting page — renders a form to create a scheduled meeting.
 */

import { useState } from "react";
import Link from "next/link";

import ScheduleForm from "@/components/ScheduleForm";

export default function SchedulePage() {
  const [success, setSuccess] = useState(false);

  return (
    <div className="flex flex-1 flex-col p-6 lg:p-10">
      {/* Back button */}
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-200"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-4 w-4"
          >
            <path
              fillRule="evenodd"
              d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z"
              clipRule="evenodd"
            />
          </svg>
          Back to Dashboard
        </Link>
      </div>

      <div className="mx-auto w-full max-w-2xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-100 sm:text-3xl">
            Schedule a Meeting
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Set up a future meeting and share the invite with participants.
          </p>
        </div>

        {/* Success banner */}
        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5 flex-shrink-0 text-emerald-400"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-medium text-emerald-300">
                Meeting scheduled successfully!
              </p>
              <p className="mt-0.5 text-xs text-emerald-400/70">
                Your meeting has been created and is ready to share.
              </p>
            </div>
            <Link
              href="/"
              className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/30"
            >
              Go to Dashboard
            </Link>
          </div>
        )}

        {/* Form card */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-8">
          <ScheduleForm onSuccess={() => setSuccess(true)} />
        </div>
      </div>
    </div>
  );
}
