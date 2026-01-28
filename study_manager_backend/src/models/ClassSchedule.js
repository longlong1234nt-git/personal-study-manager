const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Class = require('./Class');

const ClassSchedule = sequelize.define('ClassSchedule', {
  schedule_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  class_id: { type: DataTypes.INTEGER, allowNull: false },
  day_of_week: { type: DataTypes.INTEGER, allowNull: false }, // 1..7
  start_time: { type: DataTypes.TIME, allowNull: false },
  end_time: { type: DataTypes.TIME, allowNull: false },
}, { tableName: 'class_schedule', schema: 'public', timestamps: false });

// Mỗi lịch thuộc một lớp
ClassSchedule.belongsTo(Class, { foreignKey: 'class_id' });

module.exports = ClassSchedule;
