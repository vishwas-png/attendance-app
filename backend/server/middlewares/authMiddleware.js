// Only one small change: use userId instead of _id

const jwt = require('jsonwebtoken');
const { GetCommand } = require('@aws-sdk/lib-dynamodb');
const dynamoDB = require('../config/dynamodb');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DynamoDB using GetCommand (fetch by primary key)
      const result = await dynamoDB.send(new GetCommand({
        TableName: process.env.USERS_TABLE,
        Key: { userId: decoded.id }, // userId is the partition key
      }));

      if (!result.Item) {
        return res.status(401).json({ message: 'User not found' });
      }

      // Attach user to request (remove password)
      const { password, ...userWithoutPassword } = result.Item;
      req.user = userWithoutPassword;

      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  } else {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: wrong role' });
    }
    next();
  };
};

module.exports = { protect, authorizeRole };