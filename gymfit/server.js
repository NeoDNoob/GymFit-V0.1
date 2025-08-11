const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const uploadRouter = require('./src/server/routes/upload');

const app = express();
const PORT = 3002;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

// Routes
app.use('/api', uploadRouter);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}); 