/**
 * Root loading state — full-page animated spinner with Kite branding.
 */

export default function Loading() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-950">
      {/* Animated Kite logo */}
      <div className="mb-6 animate-pulse">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-2xl shadow-blue-500/30">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-8 w-8 text-white"
          >
            <path d="M4.5 4.5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h8.25a3 3 0 0 0 3-3v-9a3 3 0 0 0-3-3H4.5ZM19.94 18.75l-2.69-2.69V7.94l2.69-2.69c.944-.945 2.56-.276 2.56 1.06v11.38c0 1.336-1.616 2.005-2.56 1.06Z" />
          </svg>
        </div>
      </div>

      {/* Spinner */}
      <div className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-blue-500" />

      <p className="text-sm font-medium text-zinc-400">Loading...</p>
    </div>
  );
}
