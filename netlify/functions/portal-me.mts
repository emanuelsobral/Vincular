import type { Config } from "@netlify/functions";
import { requireSession } from "./_lib/auth.mts";
import { jsonResponse } from "./_lib/db.mts";

export default async (req: Request) => {
  if (req.method !== "GET") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }
  const session = await requireSession();
  if (!session) {
    return jsonResponse({ authenticated: false }, 200);
  }
  return jsonResponse({
    authenticated: true,
    isAdmin: session.isAdmin,
    email: session.email,
    patient: session.patient
      ? {
          id: session.patient.id,
          name: session.patient.name,
          roleLabel: session.patient.role_label,
          email: session.patient.email,
        }
      : null,
  });
};

export const config: Config = {
  path: "/api/portal/me",
};
