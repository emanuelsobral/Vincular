import type { Config } from "@netlify/functions";
import { admin } from "@netlify/identity";
import { requireSession } from "./_lib/auth.mts";
import { getSql, jsonResponse, errorResponse } from "./_lib/db.mts";

export default async (req: Request) => {
  const session = await requireSession();
  if (!session) return errorResponse("Faça login para continuar.", 401);
  if (!session.isAdmin) return errorResponse("Acesso restrito à profissional.", 403);

  const sql = getSql();

  if (req.method === "GET") {
    const patients = await sql`
      SELECT id, email, name, role_label, active, (identity_user_id IS NOT NULL) AS registered, created_at
      FROM patients
      ORDER BY active DESC, name ASC
    `;
    return jsonResponse({ patients });
  }

  if (req.method === "POST") {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return errorResponse("Dados inválidos.");

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const roleLabel = String(body.roleLabel || "Paciente adulto").trim().slice(0, 60);
    const sendInvite = body.sendInvite !== false;

    if (!name || name.length > 120) return errorResponse("Informe o nome do paciente.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return errorResponse("Informe um e-mail válido.");

    const id = crypto.randomUUID();
    try {
      await sql`
        INSERT INTO patients (id, email, name, role_label, active)
        VALUES (${id}, ${email}, ${name}, ${roleLabel}, TRUE)
      `;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("unique") || msg.includes("duplicate")) {
        return errorResponse("Já existe um paciente cadastrado com esse e-mail.", 409);
      }
      throw err;
    }

    let invited = false;
    let inviteWarning = "";
    if (sendInvite) {
      try {
        await admin.inviteUser(email, { full_name: name });
        invited = true;
      } catch (err: unknown) {
        inviteWarning =
          err instanceof Error
            ? `Paciente salvo, mas o convite por e-mail falhou: ${err.message}`
            : "Paciente salvo, mas não foi possível enviar o convite automático.";
      }
    }

    return jsonResponse({ id, email, name, roleLabel, invited, inviteWarning }, 201);
  }

  if (req.method === "PATCH") {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const id = String(body?.id || "").trim();
    if (!id) return errorResponse("Paciente não informado.");
    const active = Boolean(body?.active);
    await sql`UPDATE patients SET active = ${active} WHERE id = ${id}`;
    return jsonResponse({ id, active });
  }

  return errorResponse("Método não permitido.", 405);
};

export const config: Config = {
  path: "/api/portal/patients",
};
