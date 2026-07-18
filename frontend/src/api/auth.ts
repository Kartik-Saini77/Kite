/**
 * Auth API client.
 */

import type { User } from "@/types";

const API_BASE = "http://127.0.0.1:8000/api/v1";

export async function loginUser(name: string, email: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email }),
  });
  if (!res.ok) throw new Error("Login failed");
  return res.json();
}
