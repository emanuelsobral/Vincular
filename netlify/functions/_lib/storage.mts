import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB por anexo

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function getB2Config() {
  const endpoint = (Netlify.env.get("B2_ENDPOINT") || "").trim().replace(/\/+$/, "");
  const region = (Netlify.env.get("B2_REGION") || "us-west-004").trim().replace(/^\.+|\.+$/g, "");
  const bucket = (Netlify.env.get("B2_BUCKET") || "").trim();
  const keyId = (Netlify.env.get("B2_KEY_ID") || "").trim();
  const appKey = (Netlify.env.get("B2_APP_KEY") || "").trim();
  if (!endpoint || !bucket || !keyId || !appKey) {
    throw new Error("Variáveis do Backblaze B2 (B2_ENDPOINT, B2_BUCKET, B2_KEY_ID, B2_APP_KEY) não configuradas.");
  }
  return { endpoint, region, bucket, keyId, appKey };
}

function createB2Client() {
  const { endpoint, region, keyId, appKey, bucket } = getB2Config();
  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId: keyId, secretAccessKey: appKey },
    forcePathStyle: true,
  });
  return { client, bucket };
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 120);
  return cleaned || "anexo";
}

export async function createUploadUrl(b2Key: string, contentType: string, sizeBytes: number) {
  const { client, bucket } = createB2Client();
  const cmd = new PutObjectCommand({
    Bucket: bucket,
    Key: b2Key,
    ContentType: contentType,
    ContentLength: sizeBytes,
  });
  return getSignedUrl(client, cmd, { expiresIn: 300 });
}

export async function createDownloadUrl(b2Key: string, fileName: string) {
  const { client, bucket } = createB2Client();
  const safe = sanitizeFileName(fileName);
  const cmd = new GetObjectCommand({
    Bucket: bucket,
    Key: b2Key,
    ResponseContentDisposition: `attachment; filename="${safe}"`,
  });
  return getSignedUrl(client, cmd, { expiresIn: 300 });
}

export async function deleteObject(b2Key: string) {
  const { client, bucket } = createB2Client();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: b2Key }));
}
