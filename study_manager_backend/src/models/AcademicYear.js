const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AcademicYear = sequelize.define('AcademicYear', {
  year_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  year_name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  start_date: {
    type: DataTypes.DATEONLY // Chỉ lưu ngày, không cần giờ
  },
  end_date: {
    type: DataTypes.DATEONLY
  }
}, {
    tableName: 'academic_years',
    timestamps: false
});

module.exports = AcademicYear;