##  SearchEngine

A small MERN-style project that demonstrates **product search + ranking** for “real user” free-text queries (including typos and Hinglish like “sasta iphone”).

- **Frontend**: React + Vite UI to type queries and view ranked results.
- **Backend**: Node.js + Express microservice that keeps a product catalog **in-memory** and returns ranked search results.
- **Data**: A small dataset in `dataCollection/products_data.json`, plus a Python script that can generate synthetic CSV data.

---

### Repo structure

- `frontend/`: React UI (Vite)
- `backend/`: Express API (in-memory catalog + ranking)
- `dataCollection/`: dataset + data generator (`scrapper.py`)

---

### Prerequisites

- Node.js (: **18+**)
- npm
-  Python 3.10+ if you want to generate CSV data via `dataCollection/scrapper.py`

---

### Quick start (dev)

Install dependencies:

```bash
cd backend
npm install

cd ../frontend
npm install
```

Run backend:

```bash
cd backend
npm run dev
```

Run frontend (new terminal):

```bash
cd frontend
npm run dev
```

Open:

- **Frontend**: Vite will print a URL (usually `http://localhost:5173`)
- **Backend health**: `GET http://localhost:4000/health`

---

### Environment variables

#### Backend (`backend/.env`)

- **`PORT`**: API port (default: `4000`)
- **`SEED_DATA_PATH`**: Optional path to seed file (`.json` array or `.csv`)
  - Default: `dataCollection/products_data.json` (auto-seeded at startup if present)

Example:

```bash
PORT=4000
SEED_DATA_PATH=./dataCollection/products_data.json
```

#### Frontend (`frontend/.env`)

- **`VITE_BACKEND_URL`**: Backend base URL (default: `http://localhost:4000`)

Example:

```bash
VITE_BACKEND_URL=http://localhost:4000
```

---

### Data seeding

The backend automatically seeds the in-memory catalog on startup if the seed file exists.

- **Default seed**: `dataCollection/products_data.json`
- **Override**: set `SEED_DATA_PATH` to a `.json` or `.csv` file.

If you generate CSV using the Python script, it writes to `data/products.csv` by default (relative to where you run it). You can then either:

- Start backend with `SEED_DATA_PATH=./data/products.csv`, or
- Use the CSV import API (see below) with `"path": "data/products.csv"`.

---

### API (high-level)

The backend exposes these endpoints:

- **Health**
  - `GET /health`
- **Create a product**
  - `POST /api/v1/product`
- **Update product metadata**
  - `PUT /api/v1/product/meta-data`
- **Search (ranked)**
  - `GET /api/v1/search/product?query=...`
- **Bulk import (JSON)**
  - `POST /api/v1/catalog/import`
- **Import from CSV**
  - `POST /api/v1/catalog/import-csv`

Full endpoint documentation (request/response examples + ranking overview) is in `backend/README.md`.

---

### Optional: Seed MongoDB (separate from in-memory catalog)

The backend includes a helper script to **upsert the JSON seed data into MongoDB**:

```bash
cd backend
MONGODB_URI="mongodb://localhost:27017/search" npm run seed:mongo
```

Notes:

- This does **not** change the running search service (the search API uses the in-memory `Catalog`).
- This is only a convenience script for loading data into MongoDB if you later extend the project.

---

### Troubleshooting

- **Frontend can’t reach backend**
  - Confirm backend is running: `GET http://localhost:4000/health`
  - Set `frontend/.env` → `VITE_BACKEND_URL=http://localhost:4000`, then restart `npm run dev`
- **No results**
  - Ensure the catalog has data (seed on startup, or import via `/api/v1/catalog/import`)
- **Port already in use**
  - Change backend port: `PORT=5000 npm run dev` (and update `VITE_BACKEND_URL`)
