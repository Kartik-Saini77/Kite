"use client";

/**
 * Schedule page error boundary — displays error with retry action.
 */

export default function ScheduleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-7 w-7 text-red-400"
        >
          <path
            fillRule="evenodd"
            d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.72 6.97a.75.75 0 1 0-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06L12 13.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L13.06 12l1.72-1.72a.75.75 0 1 0-1.06-1.06L12 10.94l-1.72-1.72Z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      <div className="text-center">
        <h2 className="text-lg font-bold text-zinc-100">
          Failed to load schedule page
        </h2>
        <p className="mt-1.5 max-w-sm text-sm text-zinc-500">
          {error.message || "Something went wrong. Please try again."}
        </p>
      </div>

      <button
        onClick={reset}
        className="rounded-xl bg-blue-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-blue-600"
      >
        Try Again
      </button>
    </div>
  );
}
