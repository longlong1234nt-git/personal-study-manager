const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Tag = sequelize.define('Tag', {
  tag_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  tag_name: { type: DataTypes.STRING, allowNull: false },
  color_code: { type: DataTypes.STRING, defaultValue: '#CCCCCC' }
}, { tableName: 'tags', timestamps: false });

module.exports = Tag;