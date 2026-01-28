// src/models/FocusSession.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const FocusSession = sequelize.define('FocusSession', {
  session_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id:    { type: DataTypes.INTEGER, allowNull: false },
  task_id:    { type: DataTypes.INTEGER, allowNull: true },
  subject_id: { type: DataTypes.INTEGER, allowNull: true },
  start_time: { type: DataTypes.DATE,    allowNull: false },
  end_time:   { type: DataTypes.DATE,    allowNull: true },   // <— quan trọng
  duration_minutes: { type: DataTypes.INTEGER, allowNull: true }, // <— quan trọng
}, {
  tableName: 'focus_sessions',
  schema: 'public',
  timestamps: false,
});

module.exports = FocusSession;
