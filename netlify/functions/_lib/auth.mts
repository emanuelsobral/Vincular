import { getUser } from "@netlify/identity";
import { getSql } from "./db.mts";

export interface PatientRecord {
  id: string;
  identity_user_id: string | null;
  email: string;
  name: string;
  role_label: string;
  active: boolean;
}

export interface AuthSession {
  userId: string;
  email: string;
  isAdmin: boolean;
  patient: PatientRecord | null;
}

export async function requireSession(): Promise<AuthSession | null> {
  const user = await getUser();
  if (!user || !user.email) return null;

  const email = user.email.trim().toLowerCase();
  const adminEmails = (Netlify.env.get("ADMIN_EMAIL") || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin =
    (Array.isArray(user.roles) && user.roles.includes("admin")) ||
    adminEmails.includes(email);

  if (isAdmin) {
    return { userId: user.id, email, isAdmin: true, patient: null };
  }

  const sql = getSql();
  const rows = (await sql`
    SELECT id, identity_user_id, email, name, role_label, active
    FROM patients
    WHERE identity_user_id = ${user.id} OR LOWER(email) = ${email}
    LIMIT 1
  `) as PatientRecord[];

  const patient = rows[0] || null;
  if (!patient || !patient.active) {
    return { userId: user.id, email, isAdmin: false, patient: null };
  }

  if (!patient.identity_user_id) {
    await sql`
      UPDATE patients
      SET identity_user_id = ${user.id}
      WHERE id = ${patient.id} AND identity_user_id IS NULL
    `;
    patient.identity_user_id = user.id;
  }

  return { userId: user.id, email, isAdmin: false, patient };
}
