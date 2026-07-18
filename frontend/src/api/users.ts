/**
 * Users API client.
 *
 * Handles communication with the /api/v1/users endpoints.
 */

import type { User } from "@/types";

const API_BASE = "/api/v1";

/**
 * Fetch a user profile by ID.
 */
export async function getUser(id: number): Promise<User> {
  const res = await fetch(`${API_BASE}/users/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch user");
  return res.json();
}
