"use client";

/**
 * Root error boundary — catches unhandled errors and provides a retry action.
 */

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-950 p-6">
      {/* Icon */}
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

      {/* Message */}
      <div className="text-center">
        <h2 className="text-xl font-bold text-zinc-100">
          Something went wrong
        </h2>
        <p className="mt-2 max-w-md text-sm text-zinc-500">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
      </div>

      {/* Retry */}
      <button
        onClick={reset}
        className="rounded-xl bg-blue-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:bg-blue-600 hover:shadow-blue-500/30"
      >
        Try Again
      </button>
    </div>
  );
}
