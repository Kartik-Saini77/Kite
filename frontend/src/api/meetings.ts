/**
 * Meetings API client.
 *
 * Handles all HTTP communication with the /api/v1/meetings endpoints.
 */

import type {
  Meeting,
  MeetingCreate,
  MeetingEndResponse,
  MeetingValidationResponse,
} from "@/types";

const API_BASE = "/api/v1";

/**
 * Create a new meeting (instant or scheduled).
 */
export async function createMeeting(data: MeetingCreate, userId: number = 1): Promise<Meeting> {
  const res = await fetch(`${API_BASE}/meetings?user_id=${userId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create meeting");
  return res.json();
}

/**
 * Validate whether a meeting exists and is joinable.
 */
export async function validateMeeting(
  meetingId: string
): Promise<MeetingValidationResponse> {
  const res = await fetch(`${API_BASE}/meetings/${meetingId}/validate`, { cache: "no-store" });
  if (res.status === 404) {
    return { valid: false, meeting: null, detail: "Meeting not found or has ended." };
  }
  if (!res.ok) throw new Error("Failed to validate meeting");
  return res.json();
}

/**
 * Fetch upcoming meetings for the current user.
 */
export async function getUpcomingMeetings(userId: number = 1, limit = 10): Promise<Meeting[]> {
  const res = await fetch(`${API_BASE}/meetings/upcoming?user_id=${userId}&limit=${limit}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch upcoming meetings");
  return res.json();
}

/**
 * Fetch recent (ended) meetings for the current user.
 */
export async function getRecentMeetings(userId: number = 1, limit = 10): Promise<Meeting[]> {
  const res = await fetch(`${API_BASE}/meetings/recent?user_id=${userId}&limit=${limit}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch recent meetings");
  return res.json();
}

/**
 * End an active meeting.
 */
export async function endMeeting(
  meetingId: string
): Promise<MeetingEndResponse> {
  const res = await fetch(`${API_BASE}/meetings/${meetingId}/end`, {
    method: "PUT",
  });
  if (!res.ok) throw new Error("Failed to end meeting");
  return res.json();
}
