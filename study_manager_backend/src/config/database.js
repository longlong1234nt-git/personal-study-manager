// src/config/database.js
const { Sequelize } = require('sequelize');
require('dotenv').config();

const logging = console.log; // hoặc false để tắt log

let sequelize;

if (process.env.DATABASE_URL) {
  // Kết nối qua URL trọn gói, ví dụ: postgres://user:pass@host:5432/dbname
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging,
    // dialectOptions: { ssl: { require: true, rejectUnauthorized: false } }, // nếu dùng cloud có SSL
  });
} else {
  const DB_HOST = process.env.DB_HOST || 'localhost';
  const DB_PORT = Number(process.env.DB_PORT || 5432);
  const DB_NAME = process.env.DB_NAME || 'study_life_db';
  const DB_USER = process.env.DB_USER || 'postgres';

  // Quan trọng: đọc cả 2 tên biến, fallback '' để luôn là string
  const DB_PASS =
    (process.env.DB_PASS ?? process.env.DB_PASSWORD ?? '');

  sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
    host: DB_HOST,
    port: DB_PORT,
    dialect: 'postgres',
    logging,
  });
}

module.exports = sequelize;
