# Rancangan & Kontrak API Layar Admin (BandUp-Studio)

Dokumen ini merangkum hasil pengerjaan bagian **Al** sampai **Sab 26**:
- **Kam 24**: Rancang layar admin (struktur route, komponen, dan alur navigasi)
- **Jum 25**: Layar admin dengan data dummy (CRUD penuh lokal + filter/search)
- **Sab 26**: Sambungkan CRUD (adapter API Laravel siap pakai via `EXPO_PUBLIC_API_URL`)

## 1. Struktur Route

Semua layar admin berada di bawah `src/app/admin/`:

| Route | File | Fungsi |
| --- | --- | --- |
| `/admin` | `src/app/admin/index.tsx` | Dashboard KPI, banner sumber data (`Dummy` / `API Live`), tab Lessons & Soal, search, filter, pull-to-refresh, hapus cepat, tombol tambah |
| `/admin/lessons/new` | `src/app/admin/lessons/[id].tsx` | Tambah lesson baru |
| `/admin/lessons/:id` | `src/app/admin/lessons/[id].tsx` | Edit/hapus lesson + daftar soal milik lesson & pintasan tambah soal |
| `/admin/questions/new` | `src/app/admin/questions/[id].tsx` | Tambah soal pilihan ganda A–D (mendukung query `?lessonId=...`) |
| `/admin/questions/:id` | `src/app/admin/questions/[id].tsx` | Edit/hapus soal pilihan ganda |

Akses masuk sementara tersedia di menu **Panel Admin** pada tab Profil (`src/app/(tabs)/afsar.tsx`).

## 2. Arsitektur Data & Mode Dual (Dummy / API Live)

- **Types**: `src/types/admin.ts`
- **Data dummy**: `src/services/adminMockData.ts` (5 lessons, 10 soal pilihan ganda)
- **Service adapter**: `src/services/adminApi.ts`
  - Jika `EXPO_PUBLIC_API_URL` kosong di `.env`, aplikasi otomatis memakai **Mode Data Dummy (Lokal)** dan mendukung tombol **Reset**.
  - Jika `EXPO_PUBLIC_API_URL` diisi, aplikasi otomatis memakai **API Laravel Live** dengan header `Authorization: Bearer <token>`.
  - Token dibaca berurutan dari: `setAdminJwtToken(token)` -> `SecureStore("admin_jwt_token")` -> `supabase.auth.getSession()`.

Untuk mengaktifkan mode API live, tambahkan ke `.env` lalu restart Metro/Expo:

```env
EXPO_PUBLIC_API_URL=https://domain-laravel-kamu.tld/api
```

## 3. Kontrak Endpoint Laravel yang Diharapkan

Adapter mendukung respons `{ "data": ... }` (Laravel Resource) maupun JSON objek/array langsung.

### Lessons
| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/lessons` | List semua lesson |
| `GET` | `/lessons/:id` | Detail lesson |
| `POST` | `/lessons` | Buat lesson baru |
| `PUT` | `/lessons/:id` | Update lesson |
| `DELETE` | `/lessons/:id` | Hapus lesson |

Contoh payload `POST` / `PUT /lessons`:

```json
{
  "title": "Skimming & Scanning Paragraf",
  "category": "reading",
  "target_band": "6.5",
  "duration_minutes": 12,
  "order_index": 1,
  "status": "published",
  "description": "Latihan menemukan ide utama dan informasi spesifik."
}
```

### Questions
| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/questions?lesson_id=:id` | List soal (filter opsional by `lesson_id`) |
| `GET` | `/questions/:id` | Detail soal |
| `POST` | `/questions` | Buat soal baru |
| `PUT` | `/questions/:id` | Update soal |
| `DELETE` | `/questions/:id` | Hapus soal |

Contoh payload `POST` / `PUT /questions`:

```json
{
  "lesson_id": "1",
  "prompt": "Apa tujuan utama teknik skimming?",
  "passage": "Skimming allows candidates to grasp the overall gist...",
  "options": { "A": "...", "B": "...", "C": "...", "D": "..." },
  "option_a": "...",
  "option_b": "...",
  "option_c": "...",
  "option_d": "...",
  "correct_option": "B",
  "explanation": "Skimming digunakan untuk memahami ide pokok secara cepat.",
  "difficulty": "easy",
  "order_index": 1
}
```

> Catatan: Ketika backend Laravel + role `admin` dari Arsya sudah siap, panggil `setAdminJwtToken(jwt)` setelah login admin dan tambahkan pembatasan tampilan menu **Panel Admin** di `afsar.tsx` berdasarkan role user.
