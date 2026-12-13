# Thermal Crowd Counting & Object Detector Dashboard

Web dashboard berbasis **Next.js (TypeScript)** + **SQLite/Prisma** + **Python ROCm Inference Sidecar** untuk menguji model deteksi orang thermal UAV (**YOLO26n `best.pt`**) sambil memutar video dari perangkat lokal, lengkap dengan **ByteTrack tracking**, **ROI Polygon**, dan **Analitik Ketepatan & Crowd Counting**.

Dashboard juga menyediakan **YOLO Dataset Labeling** di `/{lang}/labeling` untuk meninjau dataset lokal, menggambar/menggeser/mengubah ukuran/menghapus kotak, dan menyimpan anotasi langsung dalam format YOLO. Secara default API membaca folder `../dataset`; ubah `DATASET_ROOT` untuk menunjuk ke direktori lain yang berisi subfolder dataset seperti `realfromvideo/`.

## Arsitektur

- **Frontend (`src/client`, `src/core`)**: Clean Architecture & DDD (`View -> Hook -> @needle-di/core UseCase -> Repository -> DataSource -> apiClient`), Zero `any`, dan dukungan 3 bahasa (`id` default, `en`, `zh`).
- **BFF & Server (`src/app/api/v1/**`, `src/server/**`)**: Semua endpoint berada di `/api/v1/**` dengan validasi `zod`, *fail-closed error handling*, dan `PrismaClient` (SQLite WAL) yang sepenuhnya *server-only*.
- **Python ROCm Inference Sidecar (`inference-service/`)**: FastAPI + Uvicorn pada `.venv-rocm` (`ROCM_PATH=/opt/rocm-7.2.1`) yang menjaga checkpoint YOLO26n tetap *warm* di GPU Radeon 8060S dengan ByteTrack stateful.

## Menjalankan Aplikasi

Jalankan kedua service (Python ROCm Inference Sidecar di port `8000` + Next.js di port `3000`) dalam satu perintah:

```bash
./scripts/dev-all.sh
```

Atau jalankan secara terpisah:

```bash
# Terminal 1 — Python ROCm Inference Sidecar (port 8000)
./inference-service/run-inference.sh

# Terminal 2 — Next.js Dashboard (port 3000)
source ~/.nvm/nvm.sh
npm run dev
```

Buka di browser:
- Live Detector: `http://localhost:3000/id` (atau `/en`, `/zh`)
- Analitik & Perbandingan Model: `http://localhost:3000/id/analytics`
- Label Dataset YOLO: `http://localhost:3000/id/labeling`

## Perintah Pengembangan

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint (Zero any)
npm run test        # Vitest unit tests
npm run build       # Production Next.js build
npm run db:push     # Sinkronisasi schema Prisma ke SQLite (data/analytics.db)
```
