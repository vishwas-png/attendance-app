// This file creates a DynamoDB client — like mongoose.connect() but for DynamoDB
// DynamoDBDocumentClient is a higher-level client that handles
// converting JS objects to DynamoDB's internal format automatically

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient } = require('@aws-sdk/lib-dynamodb');

// Create the base DynamoDB client
// It reads credentials from environment variables automatically
const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Wrap it with DocumentClient — this lets us work with plain JS objects
// instead of DynamoDB's verbose format like { "S": "hello" }
const dynamoDB = DynamoDBDocumentClient.from(client);

module.exports = dynamoDB;