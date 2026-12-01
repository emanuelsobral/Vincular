import { neon } from "@neondatabase/serverless";

export function getSql() {
  const url = Netlify.env.get("DATABASE_URL");
  if (!url) {
    throw new Error("DATABASE_URL não configurada nas variáveis de ambiente do Netlify.");
  }
  return neon(url);
}

export function jsonResponse(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status);
}
