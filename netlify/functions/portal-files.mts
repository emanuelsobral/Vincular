import type { Config, Context } from "@netlify/functions";
import { requireSession } from "./_lib/auth.mts";
import { getSql, jsonResponse, errorResponse } from "./_lib/db.mts";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_BYTES,
  sanitizeFileName,
  createUploadUrl,
  createDownloadUrl,
} from "./_lib/storage.mts";

export default async (req: Request, context: Context) => {
  const session = await requireSession();
  if (!session) return errorResponse("Faça login para continuar.", 401);
  if (!session.isAdmin && !session.patient) {
    return errorResponse("Acesso não autorizado.", 403);
  }

  const sql = getSql();

  if (req.method === "POST") {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return errorResponse("Dados inválidos.");

    const fileName = String(body.fileName || "").trim();
    const contentType = String(body.contentType || "").trim().toLowerCase();
    const sizeBytes = Number(body.sizeBytes || 0);
    const requestedPatientId = String(body.patientId || "").trim();

    if (!fileName) return errorResponse("Nome do arquivo obrigatório.");
    if (!ALLOWED_MIME_TYPES.has(contentType)) {
      return errorResponse("Formato não permitido. Envie PDF, imagem (JPG/PNG/WebP), TXT ou DOCX.");
    }
    if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE_BYTES) {
      return errorResponse("O arquivo deve ter no máximo 15 MB.");
    }

    const ownerPatientId = session.isAdmin ? requestedPatientId : session.patient!.id;
    if (!ownerPatientId) return errorResponse("Informe o paciente dono do anexo.");

    const id = crypto.randomUUID();
    const safeName = sanitizeFileName(fileName);
    const b2Key = `patients/${ownerPatientId}/${id}-${safeName}`;

    const uploadUrl = await createUploadUrl(b2Key, contentType, sizeBytes);

    await sql`
      INSERT INTO attachments (id, owner_patient_id, uploaded_by_user_id, b2_key, file_name, content_type, size_bytes)
      VALUES (${id}, ${ownerPatientId}, ${session.userId}, ${b2Key}, ${safeName}, ${contentType}, ${sizeBytes})
    `;

    return jsonResponse({ attachmentId: id, uploadUrl, fileName: safeName }, 201);
  }

  if (req.method === "GET") {
    const attachmentId = context.params?.id;
    if (!attachmentId) return errorResponse("Anexo não informado.", 400);

    const rows = (await sql`
      SELECT id, owner_patient_id, b2_key, file_name
      FROM attachments
      WHERE id = ${attachmentId}
      LIMIT 1
    `) as Array<{ id: string; owner_patient_id: string; b2_key: string; file_name: string }>;

    const file = rows[0];
    if (!file) return errorResponse("Anexo não encontrado.", 404);
    if (!session.isAdmin && file.owner_patient_id !== session.patient!.id) {
      return errorResponse("Você não tem permissão para acessar este anexo.", 403);
    }

    const downloadUrl = await createDownloadUrl(file.b2_key, file.file_name);
    return jsonResponse({ downloadUrl, fileName: file.file_name });
  }

  return errorResponse("Método não permitido.", 405);
};

export const config: Config = {
  path: ["/api/portal/files", "/api/portal/files/:id"],
};
