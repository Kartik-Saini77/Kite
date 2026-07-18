/**
 * Meeting room loading state — full-screen dark loading with connecting text.
 */

export default function MeetingLoading() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950">
      {/* Pulsing ring animation */}
      <div className="relative mb-8">
        <div className="absolute inset-0 h-20 w-20 animate-ping rounded-full bg-blue-500/20" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-2xl shadow-blue-500/30">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-9 w-9 text-white"
          >
            <path d="M4.5 4.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h8.25a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3H4.5ZM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06Z" />
          </svg>
        </div>
      </div>

      <p className="animate-pulse text-base font-medium text-zinc-300">
        Connecting to meeting...
      </p>
      <p className="mt-2 text-sm text-zinc-600">
        Please wait while we set things up
      </p>

      {/* Animated dots */}
      <div className="mt-6 flex gap-1.5">
        <div
          className="h-2 w-2 animate-bounce rounded-full bg-blue-500"
          style={{ animationDelay: "0ms" }}
        />
        <div
          className="h-2 w-2 animate-bounce rounded-full bg-blue-500"
          style={{ animationDelay: "150ms" }}
        />
        <div
          className="h-2 w-2 animate-bounce rounded-full bg-blue-500"
          style={{ animationDelay: "300ms" }}
        />
      </div>
    </div>
  );
}
