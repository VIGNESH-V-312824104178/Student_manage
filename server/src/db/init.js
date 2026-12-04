import mysql from 'mysql2/promise';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { STUDENTS_TABLE_SQL } from '../config/db.js';

dotenv.config();

async function init() {
  const dbName = process.env.DB_NAME || 'student_manage';
  const ssl =
    process.env.DB_SSL === 'true'
      ? {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
          ...(process.env.DB_SSL_CA
            ? { ca: fs.readFileSync(process.env.DB_SSL_CA, 'utf8') }
            : {}),
        }
      : undefined;

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl,
  });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
    await connection.query(`USE \`${dbName}\`;`);
    await connection.query(STUDENTS_TABLE_SQL);
    console.log(`Database "${dbName}" and "students" table are ready.`);
  } finally {
    await connection.end();
  }
}

init().catch((err) => {
  console.error('Database initialization failed:', err.message);
  process.exit(1);
});
