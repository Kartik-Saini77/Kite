import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Proxy all /api/v1/* requests to the FastAPI backend during development.
   * This avoids CORS issues and keeps the frontend/backend communication clean.
   */
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.BACKEND_URL || "http://localhost:8000"}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
