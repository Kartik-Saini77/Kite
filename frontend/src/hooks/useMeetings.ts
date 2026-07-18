/**
 * Custom hook for fetching and managing meetings data.
 *
 * Provides reactive state for upcoming and recent meetings with
 * loading/error tracking and a refresh mechanism.
 */

"use client";

import { useCallback, useEffect, useState } from "react";

import type { Meeting } from "@/types";
import { getUpcomingMeetings, getRecentMeetings } from "@/api/meetings";

interface UseMeetingsReturn {
  upcoming: Meeting[];
  recent: Meeting[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useMeetings(userId?: number): UseMeetingsReturn {
  const [upcoming, setUpcoming] = useState<Meeting[]>([]);
  const [recent, setRecent] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setUpcoming([]);
      setRecent([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [upcomingData, recentData] = await Promise.all([
        getUpcomingMeetings(userId),
        getRecentMeetings(userId),
      ]);
      setUpcoming(upcomingData);
      setRecent(recentData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch meetings");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  return { upcoming, recent, loading, error, refresh };
}
