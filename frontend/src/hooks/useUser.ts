/**
 * Custom hook for fetching the current user profile.
 */

"use client";

import { useEffect, useState } from "react";

import type { User } from "@/types";
import { getUser } from "@/api/users";

interface UseUserReturn {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export function useUser(): UseUserReturn {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchUser() {
      try {
        const storedId = localStorage.getItem("kite_user_id");
        if (!storedId) {
          if (!cancelled) {
            setUser(null);
            setLoading(false);
          }
          return;
        }

        const data = await getUser(parseInt(storedId, 10));
        if (!cancelled) setUser(data);
      } catch (err) {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Failed to fetch user");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchUser();
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading, error };
}
