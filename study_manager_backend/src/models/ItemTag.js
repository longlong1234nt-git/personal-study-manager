const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ItemTag = sequelize.define('ItemTag', {
  // Báo cho Sequelize biết các cột này là một phần của khóa chính phức hợp
  item_id: {
    type: DataTypes.INTEGER,
    primaryKey: true, // <-- Thay đổi quan trọng
    allowNull: false
  },
  tag_id: {
    type: DataTypes.INTEGER,
    primaryKey: true, // <-- Thay đổi quan trọng
    allowNull: false
  },
  item_type: {
    type: DataTypes.STRING,
    primaryKey: true, // <-- Thay đổi quan trọng
    allowNull: false
  }
}, {
    tableName: 'item_tags',
    timestamps: false,
});

module.exports = ItemTag;