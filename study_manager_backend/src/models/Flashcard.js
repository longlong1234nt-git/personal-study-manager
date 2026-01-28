// src/models/Flashcard.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Flashcard = sequelize.define('Flashcard', {
  card_id:    { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  deck_id:    { type: DataTypes.INTEGER, allowNull: false },

  // Thuộc tính của app FE/BE: front_text/back_text
  // Map vào CỘT THẬT trong DB bằng "field"
  front_text: { type: DataTypes.TEXT, allowNull: false, field: 'front_content' },
  back_text:  { type: DataTypes.TEXT, allowNull: true,  field: 'back_content' },

  note:       { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'flashcards',
  timestamps: false,    // bật true nếu bảng có created_at/updated_at
  // underscored: true, // bật nếu dùng snake_case cho timestamps
});

module.exports = Flashcard;
