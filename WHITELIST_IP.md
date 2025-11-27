# MongoDB Atlas IP Whitelist Fix

## Quick Fix: Allow All IPs (Development Only)

For development, you can allow all IPs:

1. Go to https://cloud.mongodb.com/
2. Click "Network Access" in the left sidebar
3. Click "Add IP Address"
4. Click "Allow Access from Anywhere"
5. This adds `0.0.0.0/0` (allows all IPs)
6. Click "Confirm"
7. Wait 1-2 minutes

⚠️ **Warning**: Only use this for development! For production, whitelist specific IPs.

## Specific IP Whitelist (Recommended for Production)

1. Go to https://cloud.mongodb.com/
2. Click "Network Access" in the left sidebar
3. Click "Add IP Address"
4. Click "Add Current IP Address" (recommended)
   - OR manually enter your IP: `94.156.30.27`
5. Click "Confirm"
6. Wait 1-2 minutes for changes to propagate

## Verify Your Current IP

Run this command to get your current IP:
```bash
curl https://api.ipify.org
```

## After Whitelisting

The server will automatically reconnect to MongoDB. You should see:
```
✓ MongoDB Connected: [your-cluster-name]
```

## Troubleshooting

If you still see connection errors:
1. Wait 2-3 minutes after adding IP (propagation delay)
2. Check MongoDB Atlas dashboard for connection status
3. Verify your connection string in `.env` is correct
4. Try restarting the server: `npm run server`

