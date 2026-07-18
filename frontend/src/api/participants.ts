/**
 * Participants API client.
 *
 * Handles communication with the /api/v1/meetings/{id}/participants endpoints.
 */

import type {
  JoinMeetingRequest,
  MuteAllResponse,
  Participant,
  ParticipantMuteResponse,
} from "@/types";

const API_BASE = "/api/v1";

/**
 * Join a meeting as a participant.
 */
export async function joinMeeting(
  meetingId: string,
  data: JoinMeetingRequest
): Promise<Participant> {
  const res = await fetch(`${API_BASE}/meetings/${meetingId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Meeting not found or is not active.");
  return res.json();
}

/**
 * List all active participants in a meeting.
 */
export async function getParticipants(
  meetingId: string
): Promise<Participant[]> {
  const res = await fetch(`${API_BASE}/meetings/${meetingId}/participants`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch participants");
  return res.json();
}

/**
 * Toggle mute for a specific participant.
 */
export async function toggleMute(
  meetingId: string,
  participantId: number
): Promise<ParticipantMuteResponse> {
  const res = await fetch(
    `${API_BASE}/meetings/${meetingId}/participants/${participantId}/mute`,
    { method: "PUT" }
  );
  if (!res.ok) throw new Error("Failed to toggle mute");
  return res.json();
}

/**
 * Remove a participant from a meeting.
 */
export async function removeParticipant(
  meetingId: string,
  participantId: number
): Promise<{ detail: string }> {
  const res = await fetch(
    `${API_BASE}/meetings/${meetingId}/participants/${participantId}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error("Failed to remove participant");
  return res.json();
}

/**
 * Mute all non-host participants in a meeting.
 */
export async function muteAll(meetingId: string): Promise<MuteAllResponse> {
  const res = await fetch(`${API_BASE}/meetings/${meetingId}/mute-all`, {
    method: "PUT",
  });
  if (!res.ok) throw new Error("Failed to mute all");
  return res.json();
}
