-- Schema inicial da Área do Paciente e Painel da Danielle (Neon PostgreSQL)
-- Execute uma vez no SQL Editor do Neon (ou via inicialização automática).

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  identity_user_id TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role_label TEXT NOT NULL DEFAULT 'Paciente adulto',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY,
  owner_patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  uploaded_by_user_id TEXT NOT NULL,
  b2_key TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('Arquivo', 'Link', 'Artigo')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  external_link TEXT,
  article_id TEXT,
  attachment_id TEXT REFERENCES attachments(id) ON DELETE SET NULL,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  attachment_id TEXT REFERENCES attachments(id) ON DELETE SET NULL,
  reply_method TEXT CHECK (reply_method IS NULL OR reply_method IN ('text', 'drive', 'file')),
  reply_text TEXT,
  reply_link TEXT,
  reply_attachment_id TEXT REFERENCES attachments(id) ON DELETE SET NULL,
  reply_sent_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patients_email ON patients (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_attachments_owner ON attachments (owner_patient_id);
CREATE INDEX IF NOT EXISTS idx_materials_patient ON materials (patient_id, archived);
CREATE INDEX IF NOT EXISTS idx_tasks_patient ON tasks (patient_id, archived);
