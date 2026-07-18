/**
 * TypeScript interfaces for the Kite application.
 *
 * These types mirror the Pydantic schemas defined on the FastAPI backend
 * and are consumed by the API client layer and React components.
 */

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Meeting
// ---------------------------------------------------------------------------

export interface Meeting {
  id: number;
  meeting_id: string;
  title: string;
  description: string | null;
  host_id: number;
  meeting_type: "instant" | "scheduled";
  status: "active" | "scheduled" | "ended";
  scheduled_at: string | null;
  duration_minutes: number;
  invite_link: string;
  passcode: string | null;
  created_at: string;
  ended_at: string | null;
  participants: Participant[];
}

export interface MeetingCreate {
  title: string;
  description?: string;
  meeting_type: "instant" | "scheduled";
  scheduled_at?: string;
  duration_minutes?: number;
}

export interface MeetingValidation {
  meeting_id: string;
  title: string;
  status: string;
  host_id: number;
  meeting_type: string;
}

export interface MeetingValidationResponse {
  valid: boolean;
  meeting: MeetingValidation | null;
  detail: string | null;
}

export interface MeetingEndResponse {
  meeting_id: string;
  status: string;
  ended_at: string;
}

// ---------------------------------------------------------------------------
// Participant
// ---------------------------------------------------------------------------

export interface Participant {
  id: number;
  display_name: string;
  role: "host" | "co-host" | "participant";
  is_muted: boolean;
  is_video_on: boolean;
  joined_at: string;
}

export interface JoinMeetingRequest {
  display_name: string;
  user_id?: number | null;
}

export interface ParticipantMuteResponse {
  id: number;
  display_name: string;
  is_muted: boolean;
}

export interface MuteAllResponse {
  detail: string;
  muted_count: number;
}
