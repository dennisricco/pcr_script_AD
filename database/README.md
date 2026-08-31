# PCRAD Database — Supabase PostgreSQL

## Cara Setup

### 1. Buat project Supabase baru
Buka [supabase.com](https://supabase.com) → New Project → pilih region terdekat.

### 2. Jalankan migration schema
Buka **Supabase Dashboard → SQL Editor → New Query**

Copy-paste isi file ini dan klik **Run**:
```
database/migrations/001_initial_schema.sql
```

### 3. Jalankan seed data (development only)
Copy-paste isi file ini dan klik **Run**:
```
database/seeds/002_dev_seed.sql
```

> **JANGAN jalankan seed di production.**

### 4. Ambil connection string untuk BE
Supabase Dashboard → Settings → Database → Connection String

Pilih mode **URI** → copy string seperti:
```
postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
```

Simpan di `.env` BE:
```
DATABASE_URL=postgresql://postgres:...@db.xxx.supabase.co:5432/postgres
```

---

## Struktur Tabel

| Tabel | Fungsi |
|---|---|
| `users` | Akun pengguna sistem PCRAD |
| `pcr_releases` | Pengelompokan PCR per release tag (R5.3, R6.0) |
| `pcr_records` | Master record setiap PCR |
| `pcr_queries` | SQL queries dalam setiap PCR |
| `pcr_query_attachments` | File attachment (JIRA atau manual upload) |
| `pcr_environments` | Status eksekusi per environment per PCR |
| `script_previews` | Preview script sebelum eksekusi |
| `approvals` | Workflow approval sebelum eksekusi Oracle |
| `execution_logs` | Log sesi eksekusi ke Oracle |
| `execution_query_results` | Hasil per-query dalam satu eksekusi |
| `audit_events` | Append-only audit trail semua aksi sistem |
| `system_config` | Konfigurasi sistem (bisa diubah via Settings) |

## Catatan Penting

- **RLS aktif di semua tabel** — akses hanya via BE menggunakan `SUPABASE_SERVICE_ROLE_KEY`
- **`audit_events` tidak boleh di-UPDATE/DELETE** — append-only
- **`pcr_records.jira_snapshot`** adalah JSONB immutable — snapshot saat PCR dibuat
- **`approvals.chk_no_self_approval`** — constraint DB yang mencegah self-approval
- **Password di seed data adalah placeholder** — ganti dengan bcrypt hash nyata
