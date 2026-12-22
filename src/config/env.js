import dotenv from 'dotenv';
dotenv.config();

const asNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: asNumber(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  dbHost: process.env.DB_HOST || 'localhost',
  dbPort: asNumber(process.env.DB_PORT, 5432),
  dbName: process.env.DB_NAME || 'domuyut_db',
  dbUser: process.env.DB_USER || 'postgres',
  dbPassword: process.env.DB_PASSWORD || '',
  dbSsl: process.env.DB_SSL === 'true',
  demoUserId: asNumber(process.env.DEMO_USER_ID, 1),
  freeShippingLimit: asNumber(process.env.FREE_SHIPPING_LIMIT, 5000),
  deliveryPrice: asNumber(process.env.DELIVERY_PRICE, 390)
};
