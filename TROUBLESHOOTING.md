# Troubleshooting Guide

## 403 Forbidden Error on Signup

If you're getting a 403 Forbidden error when trying to sign up, follow these steps:

### Step 1: Verify Backend is Running

1. Check if the backend server is running:
   ```bash
   cd backend
   npm run dev
   ```

2. Test the backend health endpoint:
   ```bash
   curl http://localhost:5050/api/health
   ```
   Should return: `{"status":"OK","message":"AgroCropAI Backend is running"}`

### Step 2: Check MongoDB Connection

1. Verify MongoDB is running:
   ```bash
   # For local MongoDB
   mongod
   
   # Or check if MongoDB service is running
   # macOS:
   brew services list | grep mongodb
   # Linux:
   sudo systemctl status mongodb
   ```

2. Check backend console for MongoDB connection errors

3. Verify `.env` file has correct MongoDB URI:
   ```env
   MONGODB_URI=mongodb://localhost:27017/agrocropai
   ```

### Step 3: Check Browser Console

1. Open browser DevTools (F12)
2. Go to Network tab
3. Try signing up again
4. Check the request:
   - What URL is being called?
   - What's the request method?
   - What's the response status?
   - What's the response body?

### Step 4: Check Backend Logs

Look for these in the backend console:
- `POST /api/auth/signup` - Should appear when request is received
- `Signup request received:` - Should show the request body
- Any error messages

### Step 5: Test API Directly

Try making a direct API call to test:

```bash
curl -X POST http://localhost:5050/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User"
  }'
```

If this works, the issue is with the frontend proxy or CORS.
If this fails, the issue is with the backend.

### Step 6: Check Proxy Configuration

If using React proxy, verify `frontend/package.json` has:
```json
{
  "proxy": "http://localhost:5050"
}
```

### Step 7: Common Issues and Solutions

#### Issue: "403 Forbidden" with no response body
**Solution**: 
- Check if backend is running
- Verify CORS configuration
- Check if MongoDB is connected

#### Issue: "Network Error" or "ERR_CONNECTION_REFUSED"
**Solution**: 
- Backend server is not running
- Backend is running on different port
- Check firewall settings

#### Issue: "CORS policy" error
**Solution**: 
- Check `FRONTEND_URL` in backend `.env`
- Verify CORS configuration in `backend/server.js`
- Make sure frontend URL matches exactly

#### Issue: "Validation errors"
**Solution**: 
- Check required fields are filled
- Verify email format
- Check password length (min 6 characters)
- Check username length (min 3 characters)

### Step 8: Enable More Debugging

1. Check browser console for detailed error logs
2. Check backend console for request logs
3. Enable React DevTools to see component state

### Step 9: Reset and Restart

1. Stop both frontend and backend servers
2. Clear browser cache
3. Restart backend:
   ```bash
   cd backend
   npm run dev
   ```
4. Restart frontend:
   ```bash
   cd frontend
   npm start
   ```

### Still Not Working?

1. Check if ports 3000 and 5050 are available
2. Try changing ports in `.env` and `package.json`
3. Check for any firewall or antivirus blocking connections
4. Verify Node.js version (should be v14+)
5. Reinstall dependencies:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

## Getting Help

When asking for help, provide:
1. Error message from browser console
2. Backend console logs
3. Network tab details
4. Your `.env` file (without sensitive data)
5. Node.js and npm versions
6. Operating system





