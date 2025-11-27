# How to Start AgroCropAI

## Quick Start

### Option 1: Start Both Frontend and Backend Together (Recommended)

```bash
npm run dev
```

This will start both the backend (port 3030) and frontend (port 3000) simultaneously.

### Option 2: Start Separately

**Terminal 1 - Backend:**
```bash
cd backend
npm install  # Only needed first time
npm run dev  # or: node server.js
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm install  # Only needed first time
npm start
```

### Option 3: Use the Start Script

```bash
./start-backend.sh
```

## Troubleshooting Proxy Errors

If you see `ECONNREFUSED` or proxy errors:

1. **Check if backend is running:**
   ```bash
   curl http://localhost:3030/api/health
   ```
   Should return: `{"status":"ok"}`

2. **Check if port 3030 is in use:**
   ```bash
   lsof -i :3030
   ```

3. **Kill any process on port 3030:**
   ```bash
   kill -9 $(lsof -t -i:3030)
   ```

4. **Restart the backend:**
   ```bash
   cd backend
   npm run dev
   ```

5. **Check MongoDB is running:**
   ```bash
   # For local MongoDB
   mongod
   
   # Or check if MongoDB Atlas connection is working
   ```

## Environment Setup

1. **Backend .env file** (`backend/.env`):
   ```env
   MONGODB_URI=mongodb://localhost:27017/agrocropai
   JWT_SECRET=your_secret_key
   PORT=3030
   FRONTEND_URL=http://localhost:3000
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-flash-latest
   ```

2. **Frontend** uses proxy configuration in `package.json`:
   ```json
   "proxy": "http://localhost:3030"
   ```

## Common Issues

### Backend won't start
- Check MongoDB is running
- Check if port 3030 is available
- Verify .env file exists and has correct values

### Frontend can't connect to backend
- Ensure backend is running on port 3030
- Check proxy configuration in `frontend/package.json`
- Try restarting both frontend and backend

### CORS errors
- Backend CORS is configured for `http://localhost:3000`
- If using a different port, update `FRONTEND_URL` in backend `.env`

## Health Check

Once both servers are running:

- **Backend Health:** http://localhost:3030/api/health
- **Frontend:** http://localhost:3000

