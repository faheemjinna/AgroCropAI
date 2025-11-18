# Quick Start Guide

## 🚀 Getting Started in 3 Steps

### Step 1: Install Dependencies
```bash
npm run install-all
```

### Step 2: Configure Environment
```bash
cd backend
cp env.example .env
# Edit .env with your MongoDB connection string
```

### Step 3: Start the Application
```bash
# From root directory
npm run dev
```

That's it! The application will be running at:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:3030

## 📝 First Time Setup

1. **Create a MongoDB database:**
   - Local: Make sure MongoDB is running (`mongod`)
   - Cloud: Use MongoDB Atlas (free tier available)

2. **Update backend/.env:**
   ```env
   MONGODB_URI=mongodb://localhost:27017/agrocropai
   JWT_SECRET=your_random_secret_key_here
   PORT=3030
   ```

3. **Sign up for a new account:**
   - Visit http://localhost:3000
   - Click "Sign up"
   - Fill in your details
   - You'll be redirected to the dashboard

## 🎯 Testing the API

### Health Check
```bash
curl http://localhost:3030/api/health
```

### Sign Up
```bash
curl -X POST http://localhost:3030/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Login
```bash
curl -X POST http://localhost:3030/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## 📁 Project Structure Overview

```
AgroCropAI/
├── backend/              # Node.js/Express backend
│   ├── models/          # MongoDB models (User)
│   ├── routes/          # API routes (auth, users, crops)
│   ├── middleware/      # Auth middleware
│   └── server.js        # Main server file
├── frontend/            # React frontend
│   └── src/
│       ├── pages/       # Login, Signup, Dashboard
│       ├── components/  # Reusable components
│       ├── context/     # Auth context
│       └── utils/       # API utilities
└── README.md            # Full documentation
```

## 🔧 Common Commands

```bash
# Install all dependencies
npm run install-all

# Run both frontend and backend
npm run dev

# Run backend only
npm run server

# Run frontend only
npm run client

# Install backend dependencies
npm run install-server

# Install frontend dependencies
npm run install-client
```

## 🐛 Troubleshooting

**MongoDB Connection Error:**
- Check if MongoDB is running
- Verify connection string in `.env`
- For Atlas: Check network access settings

**Port Already in Use:**
- Change PORT in backend/.env
- Or kill the process using the port

**CORS Errors:**
- Verify FRONTEND_URL in backend/.env matches frontend URL
- Check backend/server.js CORS configuration

## 📚 Next Steps

1. ✅ User authentication is complete
2. 🔄 Integrate LLM for crop recommendations
3. 🔄 Add yield prediction functionality
4. 🔄 Implement weather API integration
5. 🔄 Add analytics dashboard

## 💡 Tips

- Use MongoDB Compass for easy database visualization
- Check browser console and terminal for detailed error messages
- All API endpoints require authentication except `/api/auth/signup` and `/api/auth/login`





