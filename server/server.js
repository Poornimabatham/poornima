require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const sequelize = require('./config/db');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/userRoutes');
const { handleUploadErrors } = require('./middleware/upload');

const { verifySchema } = require('./utils/dbSchema');


const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Error handling middleware
app.use(handleUploadErrors);

// Handle 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'development' 
      ? err.message 
      : 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Sync database and start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connection has been established successfully.');
    
    // Sync all models with the database
    await sequelize.sync({ alter: true });
    console.log('Database synchronized');
    
    // Verify and update database schema if needed
    await verifySchema(sequelize);
    console.log('Database schema verified');
    
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log('API Documentation:');
      console.log(`- Register: POST http://localhost:${PORT}/api/auth/register`);
      console.log(`- Login: POST http://localhost:${PORT}/api/auth/login`);
      console.log(`- Get Profile: GET http://localhost:${PORT}/api/users/me`);
      console.log(`- Update Profile: PUT http://localhost:${PORT}/api/users/me`);
      console.log(`- Get All Users (Admin): GET http://localhost:${PORT}/api/users`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
};

startServer();
