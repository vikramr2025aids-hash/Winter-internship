# Winter Arc Store

## Start the MongoDB API

Start a local MongoDB server, then open a terminal in `Desktop\node\Backend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The default `.env.example` connects to MongoDB at `mongodb://127.0.0.1:27017/winter_arc`.
For MongoDB Atlas, replace `MONGODB_URI` in `Backend/.env` with your connection string.
Keep `.env` private; it is ignored by Git.

## Start the frontend

In a second terminal, open `Desktop\node\node` and run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Its `/api` proxy forwards registration requests to
the API on port 5000.

Run frontend checks from `Desktop\node\node`:

```powershell
npm run build
npm run lint
```
