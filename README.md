# AgroCropAI

A comprehensive crop recommendation and yield prediction system using LLM (Large Language Models) technology. This application helps farmers make informed decisions about crop selection and predict potential yields based on various factors.

## Features

- 🔐 User Authentication (Signup/Login)
- 👤 User Profile Management
- 🌾 Crop Recommendation (LLM-powered)
- 📊 Yield Prediction (LLM-powered)
- 📍 Location-based Recommendations
- 🏡 Farm Details Tracking

## Tech Stack

### Backend
- **Node.js** with **Express.js**
- **MongoDB** with **Mongoose**
- **JWT** for authentication
- **bcryptjs** for password hashing

### Frontend
- **React.js**
- **React Router** for navigation
- **Axios** for API calls
- **React Toastify** for notifications

## Project Structure

```
AgroCropAI/
├── backend/
│   ├── models/
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   └── crops.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
├── package.json
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd AgroCropAI
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

   Or use the convenience script:
   ```bash
   npm run install-all
   ```

3. **Configure Environment Variables**

   Create a `.env` file in the `backend` directory:
   ```bash
   cd backend
   cp .env.example .env
   ```

   Edit `.env` and update the following:
   ```env
   MONGODB_URI=mongodb://localhost:27017/agrocropai
   JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
   PORT=5050
   FRONTEND_URL=http://localhost:3000
   ```

4. **Start MongoDB**

   Make sure MongoDB is running on your system:
   ```bash
   # For local MongoDB
   mongod
   
   # Or use MongoDB Atlas connection string in .env
   ```

5. **Run the Application**

   **Option 1: Run both frontend and backend together**
   ```bash
   npm run dev
   ```

   **Option 2: Run separately**
   
   Terminal 1 (Backend):
   ```bash
   cd backend
   npm run dev
   ```

   Terminal 2 (Frontend):
   ```bash
   cd frontend
   npm start
   ```

6. **Access the Application**

   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5050
   - Health Check: http://localhost:5050/api/health

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)

### Users
- `GET /api/users/profile` - Get user profile (Protected)
- `PUT /api/users/profile` - Update user profile (Protected)

### Crops
- `POST /api/crops/recommend` - Get crop recommendations (Protected)
- `POST /api/crops/predict-yield` - Predict crop yield (Protected)

## User Model

The user model includes:
- Basic info: username, email, password, firstName, lastName, phone
- Location: country, state, city, coordinates
- Farm details: farmSize, farmType, soilType, irrigationType
- Role: farmer, researcher, admin
- Timestamps: createdAt, updatedAt

## Next Steps

1. **LLM Integration**: Integrate with OpenAI, Anthropic, or other LLM services for crop recommendations and yield predictions
2. **Weather API Integration**: Add weather data for more accurate predictions
3. **Advanced Analytics**: Implement data visualization and analytics dashboard
4. **Historical Data**: Store and analyze historical crop performance
5. **Mobile App**: Develop a mobile application for easier access

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License





