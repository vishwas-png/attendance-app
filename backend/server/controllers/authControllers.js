const { PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');
const dynamoDB = require('../config/dynamodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid'); // generates unique IDs

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

// POST /api/auth/signup
const signup = async (req, res) => {
  const { username, email, password, role } = req.body;

  try {
    // Step 1: Check if email already exists using the GSI we created
    // QueryCommand = search using an index
    const existingUser = await dynamoDB.send(new QueryCommand({
      TableName: process.env.USERS_TABLE,
      IndexName: 'email-index',        // the GSI we created
      KeyConditionExpression: 'email = :email', // find where email equals...
      ExpressionAttributeValues: {
        ':email': email,               // ...this value
      },
    }));

    if (existingUser.Items && existingUser.Items.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Step 2: Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Step 3: Create new user item
    const userId = uuidv4(); // e.g. "550e8400-e29b-41d4-a716-446655440000"
    const newUser = {
      userId,
      username,
      email,
      password: hashedPassword,
      role,
      createdAt: new Date().toISOString(), // DynamoDB has no auto timestamps
    };

    // Step 4: Save to DynamoDB
    // PutCommand = insert an item (like insertOne in MongoDB)
    await dynamoDB.send(new PutCommand({
      TableName: process.env.USERS_TABLE,
      Item: newUser,
    }));

    // Step 5: Return user data and token (never return the password)
    res.status(201).json({
      userId,
      username,
      email,
      role,
      token: generateToken(userId),
    });

  } catch (error) {
    console.error('FULL ERROR:', JSON.stringify(error, null, 2))
    
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user by email using the GSI
    const result = await dynamoDB.send(new QueryCommand({
      TableName: process.env.USERS_TABLE,
      IndexName: 'email-index',
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email },
    }));

    const user = result.Items?.[0]; // get first result

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Compare entered password with hashed password in DB
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      userId: user.userId,
      username: user.username,
      email: user.email,
      role: user.role,
      token: generateToken(user.userId),
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { signup, login };