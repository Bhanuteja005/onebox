import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://onebox:onebox_dev_pass@localhost:5432/onebox',
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  elasticsearch: {
    url: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    indexName: 'emails',
  },
  
  chroma: {
    url: process.env.CHROMA_URL || 'http://localhost:8000',
    collectionName: 'email_contexts',
  },
  
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  },
  
  slack: {
    webhookUrl: process.env.SLACK_WEBHOOK_URL || '',
  },
  
  webhook: {
    externalUrl: process.env.EXTERNAL_WEBHOOK_URL || '',
  },
  
  encryption: {
    secret: process.env.ENCRYPTION_SECRET || 'change-this-to-a-random-32-char-string',
  },
  
  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
};
