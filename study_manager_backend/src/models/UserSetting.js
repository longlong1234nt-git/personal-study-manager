const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UserSetting = sequelize.define('UserSetting', {
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true // Vừa là khóa chính, vừa là khóa ngoại
  },
  theme: {
    type: DataTypes.STRING,
    defaultValue: 'light'
  },
  notifications_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, { tableName: 'user_settings', timestamps: false });

module.exports = UserSetting;