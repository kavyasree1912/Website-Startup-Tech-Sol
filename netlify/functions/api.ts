import express from 'express';
import serverless from 'serverless-http';
import dotenv from 'dotenv';
import { initDatabase } from '../../server/db.js';
import { apiRouter } from '../../server/routes.js';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

let dbInitialized = false;
app.use((_req, _res, next) => {
  if (!dbInitialized) {
    initDatabase();
    dbInitialized = true;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', runtime: 'netlify-functions', timestamp: new Date().toISOString() });
});

app.get('/.netlify/functions/api/health', (_req, res) => {
  res.json({ status: 'ok', runtime: 'netlify-functions', timestamp: new Date().toISOString() });
});

app.use('/api', apiRouter);
app.use('/.netlify/functions/api', apiRouter);

export const handler = serverless(app);
