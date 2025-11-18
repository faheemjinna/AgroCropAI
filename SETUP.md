# Setup Guide

## Quick Start

1. **Install all dependencies:**

   ```bash
   npm run install-all
   ```

2. **Set up backend environment:**

   ```bash
   cd backend
   cp env.example .env
   # Edit .env with your MongoDB connection and JWT secret
   ```

3. **Make sure MongoDB is running:**

   - Local: `mongod` or use MongoDB Compass
   - Cloud: Use MongoDB Atlas connection string in `.env`

4. **Start the application:**
   ```bash
   npm run dev
   ```

## Detailed Setup

### Backend Setup

1. Navigate to backend directory:

   ```bash
   cd backend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create `.env` file:

   ```bash
   cp env.example .env
   ```

4. Update `.env` with your configurations:

   - `MONGODB_URI`: Your MongoDB connection string
   - `JWT_SECRET`: A random secret string for JWT tokens
   - `PORT`: Backend server port (default: 3030)

5. Start the backend server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to frontend directory:

   ```bash
   cd frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm start
   ```

The frontend will automatically open at http://localhost:3000

## MongoDB Setup Options

### Option 1: Local MongoDB

1. Install MongoDB locally
2. Start MongoDB service:
   ```bash
   mongod
   ```
3. Use connection string: `mongodb://localhost:27017/agrocropai`

### Option 2: MongoDB Atlas (Cloud)

1. Create a free account at https://www.mongodb.com/cloud/atlas
2. Create a new cluster
3. Get your connection string
4. Update `MONGODB_URI` in `.env` with your Atlas connection string

## Testing the Setup

1. **Test Backend:**

   - Visit: http://localhost:3030/api/health
   - Should return: `{"status":"OK","message":"AgroCropAI Backend is running"}`

2. **Test Frontend:**

   - Visit: http://localhost:3000
   - You should see the login page

3. **Test Authentication:**
   - Click "Sign up" to create a new account
   - Fill in the registration form
   - After signup, you'll be redirected to the dashboard
   - Logout and test login functionality

## Troubleshooting

### MongoDB Connection Issues

- Ensure MongoDB is running
- Check the connection string in `.env`
- Verify network/firewall settings for cloud MongoDB

### Port Already in Use

- Change `PORT` in backend `.env` file
- Update frontend proxy in `frontend/package.json` if needed

### CORS Issues

- Ensure `FRONTEND_URL` in backend `.env` matches your frontend URL
- Check backend CORS configuration in `server.js`




