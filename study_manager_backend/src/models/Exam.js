const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Exam = sequelize.define('Exam', {
  exam_id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
subject_id: { 
    type: DataTypes.INTEGER, 
    allowNull: true  
  },
  exam_name: { type: DataTypes.STRING, allowNull: false },
  exam_date: { type: DataTypes.DATEONLY, allowNull: false }, // YYYY-MM-DD
  start_time: { type: DataTypes.TIME, allowNull: true },     // HH:MM[:SS]
  duration_minutes: { type: DataTypes.INTEGER, allowNull: true },
  room: { type: DataTypes.STRING, allowNull: true },
  note: { type: DataTypes.TEXT, allowNull: true }
}, {
  tableName: 'exams',
  schema: 'public',
  timestamps: false,
  underscored: true
});

module.exports = Exam;
