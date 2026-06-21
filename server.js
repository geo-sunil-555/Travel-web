const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB successfully!');
    seedDefaultUser();
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Seeding helper to ensure the user Jane Smith exists
async function seedDefaultUser() {
  try {
    const existingUser = await User.findOne({ email: 'jane@example.com' });
    if (!existingUser) {
      const defaultUser = new User({
        name: 'Jane Smith',
        email: 'jane@example.com',
        mobile: '9876543210',
        address: '123 Luxury Way, Beverly Hills, CA',
        password: 'password123'
      });
      await defaultUser.save();
      console.log('Seeded default user: jane@example.com / password123');
    }
  } catch (err) {
    console.error('Error seeding default user:', err);
  }
}

// Routes

// 1. User Registration
app.post('/api/auth/register', async (req, res) => {
  const { name, email, mobile, address, password } = req.body;

  if (!name || !email || !mobile || !address || !password) {
    return res.status(400).json({ message: 'Please complete all registration fields.' });
  }

  try {
    // Check if email already exists
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'An account with this email address already exists.' });
    }

    // Check if mobile already exists
    const mobileExists = await User.findOne({ mobile });
    if (mobileExists) {
      return res.status(400).json({ message: 'An account with this mobile number already exists.' });
    }

    // Create user
    const newUser = new User({ name, email, mobile, address, password });
    await newUser.save();

    // Respond back with details (excluding password)
    const userResponse = {
      name: newUser.name,
      email: newUser.email,
      mobile: newUser.mobile,
      address: newUser.address
    };

    return res.status(201).json({
      message: 'Account created successfully!',
      user: userResponse
    });

  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'Server error during registration. Please try again.' });
  }
});

// 2. User Login / Verification
app.post('/api/auth/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ message: 'Please fill out all fields.' });
  }

  try {
    // Search user by email or mobile
    const user = await User.findOne({
      $or: [
        { email: identifier },
        { mobile: identifier }
      ]
    });

    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid email/mobile or password. Please try again.' });
    }

    // Login successful
    const userResponse = {
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      address: user.address
    };

    return res.status(200).json({
      message: `Welcome back, ${user.name}!`,
      user: userResponse
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login. Please try again.' });
  }
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Express server is running on port ${PORT}`);
});
