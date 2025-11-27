#!/bin/bash

# Script to start the backend server with proper error handling

echo "🚀 Starting AgroCropAI Backend Server..."
echo ""

# Check if we're in the right directory
if [ ! -f "backend/server.js" ]; then
    echo "❌ Error: backend/server.js not found"
    echo "Please run this script from the project root directory"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    cd backend
    npm install
    cd ..
fi

# Check if .env file exists
if [ ! -f "backend/.env" ]; then
    echo "⚠️  Warning: backend/.env file not found"
    echo "Creating .env from env.example..."
    if [ -f "backend/env.example" ]; then
        cp backend/env.example backend/.env
        echo "✅ Created .env file. Please update it with your configuration."
    else
        echo "❌ Error: backend/env.example not found"
        exit 1
    fi
fi

# Start the server
echo "🔧 Starting server on port 3030..."
cd backend
node server.js

