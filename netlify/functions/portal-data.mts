import type { Config } from "@netlify/functions";
import { requireSession } from "./_lib/auth.mts";
import { getSql, jsonResponse, errorResponse } from "./_lib/db.mts";

const SAFE_HTTPS = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
};

export default async (req: Request) => {
  const session = await requireSession();
  if (!session) return errorResponse("Faça login para continuar.", 401);
  if (!session.isAdmin && !session.patient) {
    return errorResponse("Seu cadastro ainda não está ativo na Vincular. Fale com Danielle.", 403);
  }

  const sql = getSql();

  if (req.method === "GET") {
    if (session.isAdmin) {
      const [patients, materials, tasks] = await Promise.all([
        sql`SELECT id, email, name, role_label, active, (identity_user_id IS NOT NULL) AS registered FROM patients ORDER BY active DESC, name ASC`,
        sql`
          SELECT m.*, a.file_name, a.content_type, a.size_bytes
          FROM materials m
          LEFT JOIN attachments a ON a.id = m.attachment_id
          ORDER BY m.created_at DESC
        `,
        sql`
          SELECT t.*,
                 ta.file_name AS task_file_name, ta.content_type AS task_file_type, ta.size_bytes AS task_file_size,
                 ra.file_name AS reply_file_name, ra.content_type AS reply_file_type, ra.size_bytes AS reply_file_size
          FROM tasks t
          LEFT JOIN attachments ta ON ta.id = t.attachment_id
          LEFT JOIN attachments ra ON ra.id = t.reply_attachment_id
          ORDER BY t.created_at DESC
        `,
      ]);
      return jsonResponse({ isAdmin: true, patients, materials, tasks });
    }

    const patientId = session.patient!.id;
    const [materials, tasks] = await Promise.all([
      sql`
        SELECT m.*, a.file_name, a.content_type, a.size_bytes
        FROM materials m
        LEFT JOIN attachments a ON a.id = m.attachment_id
        WHERE m.patient_id = ${patientId} AND m.archived = FALSE
        ORDER BY m.created_at DESC
      `,
      sql`
        SELECT t.*,
               ta.file_name AS task_file_name, ta.content_type AS task_file_type, ta.size_bytes AS task_file_size,
               ra.file_name AS reply_file_name, ra.content_type AS reply_file_type, ra.size_bytes AS reply_file_size
        FROM tasks t
        LEFT JOIN attachments ta ON ta.id = t.attachment_id
        LEFT JOIN attachments ra ON ra.id = t.reply_attachment_id
        WHERE t.patient_id = ${patientId} AND t.archived = FALSE
        ORDER BY t.created_at DESC
      `,
    ]);
    return jsonResponse({ isAdmin: false, patient: session.patient, materials, tasks });
  }

  if (req.method === "POST") {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return errorResponse("Dados inválidos.");
    const action = String(body.action || "");

    if (action === "create-material") {
      if (!session.isAdmin) return errorResponse("Apenas a profissional pode compartilhar materiais.", 403);
      const patientId = String(body.patientId || "").trim();
      const kind = String(body.kind || "Arquivo");
      const title = String(body.title || "").trim().slice(0, 140);
      const text = String(body.body || "").trim().slice(0, 2000);
      const externalLink = body.externalLink ? String(body.externalLink).trim() : null;
      const attachmentId = body.attachmentId ? String(body.attachmentId).trim() : null;

      if (!patientId || !title || !text) return errorResponse("Preencha destinatário, título e orientação.");
      if (!["Arquivo", "Link", "Artigo"].includes(kind)) return errorResponse("Tipo de material inválido.");
      if (externalLink && !SAFE_HTTPS(externalLink)) return errorResponse("Use um link HTTPS válido.");

      const id = crypto.randomUUID();
      await sql`
        INSERT INTO materials (id, patient_id, kind, title, body, external_link, attachment_id)
        VALUES (${id}, ${patientId}, ${kind}, ${title}, ${text}, ${externalLink}, ${attachmentId})
      `;
      return jsonResponse({ id }, 201);
    }

    if (action === "create-task") {
      if (!session.isAdmin) return errorResponse("Apenas a profissional pode criar tarefas.", 403);
      const patientId = String(body.patientId || "").trim();
      const title = String(body.title || "").trim().slice(0, 140);
      const text = String(body.body || "").trim().slice(0, 2500);
      const attachmentId = body.attachmentId ? String(body.attachmentId).trim() : null;

      if (!patientId || !title || !text) return errorResponse("Preencha destinatário, título e orientação da tarefa.");

      const id = crypto.randomUUID();
      await sql`
        INSERT INTO tasks (id, patient_id, title, body, attachment_id)
        VALUES (${id}, ${patientId}, ${title}, ${text}, ${attachmentId})
      `;
      return jsonResponse({ id }, 201);
    }

    if (action === "submit-reply") {
      const taskId = String(body.taskId || "").trim();
      const method = String(body.method || "text");
      const replyText = body.text ? String(body.text).trim().slice(0, 5000) : null;
      const replyLink = body.link ? String(body.link).trim() : null;
      const replyAttachmentId = body.attachmentId ? String(body.attachmentId).trim() : null;

      if (!taskId) return errorResponse("Tarefa não informada.");
      if (!["text", "drive", "file"].includes(method)) return errorResponse("Método de resposta inválido.");
      if (method === "text" && !replyText) return errorResponse("Escreva sua resposta antes de enviar.");
      if (method === "drive" && (!replyLink || !SAFE_HTTPS(replyLink))) {
        return errorResponse("Informe um link HTTPS válido.");
      }
      if (method === "file" && !replyAttachmentId) {
        return errorResponse("Envie um arquivo antes de concluir a entrega.");
      }

      const rows = (await sql`SELECT id, patient_id, archived FROM tasks WHERE id = ${taskId} LIMIT 1`) as Array<{
        id: string;
        patient_id: string;
        archived: boolean;
      }>;
      const task = rows[0];
      if (!task || task.archived) return errorResponse("Tarefa indisponível.", 404);
      if (!session.isAdmin && task.patient_id !== session.patient!.id) {
        return errorResponse("Você não tem permissão para responder a esta tarefa.", 403);
      }

      await sql`
        UPDATE tasks
        SET reply_method = ${method},
            reply_text = ${method === "text" ? replyText : null},
            reply_link = ${method === "drive" ? replyLink : null},
            reply_attachment_id = ${method === "file" ? replyAttachmentId : null},
            reply_sent_at = NOW(),
            reviewed_at = NULL
        WHERE id = ${taskId}
      `;
      return jsonResponse({ id: taskId, status: "delivered" });
    }

    return errorResponse("Ação inválida.");
  }

  if (req.method === "PATCH") {
    if (!session.isAdmin) return errorResponse("Acesso restrito à profissional.", 403);
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const action = String(body?.action || "");
    const id = String(body?.id || "").trim();
    if (!id) return errorResponse("Registro não informado.");

    if (action === "mark-reviewed") {
      await sql`UPDATE tasks SET reviewed_at = NOW() WHERE id = ${id} AND reply_sent_at IS NOT NULL`;
      return jsonResponse({ id, reviewed: true });
    }

    if (action === "archive") {
      const kind = String(body?.kind || "");
      const archived = Boolean(body?.archived);
      if (kind === "material") {
        await sql`UPDATE materials SET archived = ${archived} WHERE id = ${id}`;
        return jsonResponse({ id, archived });
      }
      if (kind === "task") {
        await sql`UPDATE tasks SET archived = ${archived} WHERE id = ${id}`;
        return jsonResponse({ id, archived });
      }
    }

    return errorResponse("Ação inválida.");
  }

  return errorResponse("Método não permitido.", 405);
};

export const config: Config = {
  path: "/api/portal/data",
};
