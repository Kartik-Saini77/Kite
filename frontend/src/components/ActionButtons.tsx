/**
 * ActionButtons — dashboard quick-action grid mimicking Zoom's 4-button layout.
 *
 * - New Meeting: creates an instant meeting and navigates to it
 * - Join: navigates to /join
 * - Schedule: navigates to /schedule
 * - Share Screen: placeholder with "Coming soon" toast
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createMeeting } from "@/api/meetings";
import { useUser } from "@/hooks/useUser";

export default function ActionButtons() {
  const router = useRouter();
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const { user } = useUser();

  const handleNewMeeting = async () => {
    if (creatingMeeting) return;
    setCreatingMeeting(true);
    try {
      const meeting = await createMeeting({
        title: "Instant Meeting",
        meeting_type: "instant",
      }, user?.id || 1);
      router.push(`/meeting/${meeting.meeting_id}`);
    } catch {
      setToast("Failed to create meeting");
      setTimeout(() => setToast(null), 3000);
    } finally {
      setCreatingMeeting(false);
    }
  };

  const actions = [
    {
      label: "New Meeting",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
          <path d="M4.5 4.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h8.25a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3H4.5ZM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06Z" />
        </svg>
      ),
      color: "from-orange-500 to-orange-600",
      shadow: "shadow-orange-500/25",
      onClick: handleNewMeeting,
      loading: creatingMeeting,
    },
    {
      label: "Join",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
          <path fillRule="evenodd" d="M12 3.75a.75.75 0 0 1 .75.75v6.75h6.75a.75.75 0 0 1 0 1.5h-6.75v6.75a.75.75 0 0 1-1.5 0v-6.75H4.5a.75.75 0 0 1 0-1.5h6.75V4.5a.75.75 0 0 1 .75-.75Z" clipRule="evenodd" />
        </svg>
      ),
      color: "from-blue-500 to-blue-600",
      shadow: "shadow-blue-500/25",
      onClick: () => router.push("/join"),
      loading: false,
    },
    {
      label: "Schedule",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
          <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 0 1 7.5 3v1.5h9V3a.75.75 0 0 1 1.5 0v1.5h.75a3 3 0 0 1 3 3v11.25a3 3 0 0 1-3 3H5.25a3 3 0 0 1-3-3V7.5a3 3 0 0 1 3-3H6V3a.75.75 0 0 1 .75-.75Zm13.5 9a1.5 1.5 0 0 0-1.5-1.5H5.25a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h13.5a1.5 1.5 0 0 0 1.5-1.5v-7.5Z" clipRule="evenodd" />
        </svg>
      ),
      color: "from-blue-500 to-blue-600",
      shadow: "shadow-blue-500/25",
      onClick: () => router.push("/schedule"),
      loading: false,
    },
  ];

  return (
    <div className="relative">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {actions.map((action) => (
          <button
            key={action.label}
            onClick={action.onClick}
            disabled={action.loading}
            className="group flex flex-col items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6 transition-all duration-200 hover:border-zinc-700 hover:bg-zinc-800/80 hover:shadow-lg active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60"
          >
            {/* Icon container */}
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${action.color} ${action.shadow} shadow-lg text-white transition-transform duration-200 group-hover:scale-110`}
            >
              {action.loading ? (
                <svg
                  className="h-6 w-6 animate-spin text-white"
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
              ) : (
                action.icon
              )}
            </div>
            {/* Label */}
            <span className="text-sm font-medium text-zinc-300 transition-colors group-hover:text-zinc-100">
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* Toast notification */}
      {toast && (
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 animate-slide-up">
          <div className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 shadow-xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
