## ElectroFind Frontend (React + Vite)

This is the UI for the product search + ranking demo.

---

### Run locally

Install:

```bash
npm install
```

Start dev server:

```bash
npm run dev
```

Vite will print the local URL (usually `http://localhost:5173`).

---

### Configure backend URL

By default the UI calls the backend at `http://localhost:4000`.

To override, create `frontend/.env`:

```bash
VITE_BACKEND_URL=http://localhost:4000
```

Restart `npm run dev` after changing `.env`.

---

### Notes

- Search requests go to: `GET /api/v1/search/product?query=...`
- The app includes sample queries (typos + Hinglish) to demonstrate ranking behavior.
