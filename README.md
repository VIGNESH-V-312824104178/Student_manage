# Student Management System

A full-stack Student Management System built with **React.js (Vite)**, **Node.js**, **Express.js**, and **MySQL / TiDB Cloud**.

## Features
- **Full CRUD**: Create, read, update, and delete student records with validation and duplicate checks (`student_id`, `email`).
- **Search & Filters**: Live debounced search across Student ID, name, email, and department, plus department, status, sorting, and pagination.
- **Dashboard Stats**: Total students, active students, graduated students, and average GPA.
- **TiDB Cloud Ready**: Pre-configured TLS/SSL support (`DB_SSL=true`) and automatic schema creation.

## Project Structure
- `server/` — Express API, `mysql2` pool, schema initializer, and Vitest + Supertest suite
- `client/` — React + Vite frontend
- `package.json` — Root convenience scripts

## Connecting to TiDB Cloud
1. In the **TiDB Cloud Console**, open your cluster and click **Connect** (top right).
2. Choose **Node.js** (or **General**) as the connection method and copy:
   - **Host** (e.g. `gateway01.us-west-2.prod.aws.tidbcloud.com`)
   - **Port**: `4000`
   - **User** (e.g. `2abcXYZ.root`)
   - **Password** (generate or use the password you set)
3. In **Cluster Overview -> Security / IP Access List**, allow your local IP (for local testing) or `0.0.0.0/0` (if deploying to a cloud host with dynamic IPs).
4. Create `server/.env` from `server/.env.example` and fill in your TiDB Cloud values:
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_ORIGIN=http://localhost:5173

   DB_HOST=your-tidb-host.tidbcloud.com
   DB_PORT=4000
   DB_USER=your-tidb-username
   DB_PASSWORD=your-tidb-password
   DB_NAME=student_manage
   DB_SSL=true
   ```
5. Initialize the database and `students` table:
   ```bash
   npm run init-db
   ```

## Running Locally
Start the backend and frontend in two terminals:
```bash
npm run dev:server
npm run dev:client
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

## Testing
```bash
npm test
npm run build
```

## Deployment
### Option A: Single-Service Deploy (Render / Railway / Fly.io)
The Express server automatically serves `client/dist` when present:
- **Build Command**: `npm run install:all && npm run build`
- **Start Command**: `npm start`
- **Environment Variables**: `NODE_ENV=production`, `DB_HOST`, `DB_PORT=4000`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=student_manage`, `DB_SSL=true`

### Option B: Split Deploy (Vercel for Frontend + Render/Railway for Backend)
1. Deploy `server/` with the `DB_*` variables and `CLIENT_ORIGIN=https://your-vercel-app.vercel.app`.
2. Deploy `client/` on Vercel with `VITE_API_URL=https://your-backend-url.onrender.com`.
