const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Subject = require('./Subject');

const Class = sequelize.define('Class', {
  class_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  subject_id: { type: DataTypes.INTEGER, allowNull: false },
  class_type: { type: DataTypes.STRING(50), allowNull: true },
  room_number: { type: DataTypes.STRING(50), allowNull: true },
  teacher_name: { type: DataTypes.STRING(100), allowNull: true },
}, { tableName: 'classes', schema: 'public', timestamps: false });

// Mỗi lớp thuộc một môn
Class.belongsTo(Subject, { foreignKey: 'subject_id' });

module.exports = Class;
