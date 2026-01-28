const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Card = sequelize.define('Card', {
  card_id:     { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id:     { type: DataTypes.INTEGER, allowNull: false },
  deck_id:     { type: DataTypes.INTEGER, allowNull: false },

  // Nội dung thẻ
  front_text:  { type: DataTypes.TEXT, allowNull: true },
  back_text:   { type: DataTypes.TEXT, allowNull: true },

  // Công thức LaTeX (tuỳ chọn)
  latex_front: { type: DataTypes.TEXT, allowNull: true },
  latex_back:  { type: DataTypes.TEXT, allowNull: true },

  // tag & extra (JSON) để linh hoạt (yêu cầu PG >=9.4 cho JSONB)
  tags:        { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  extra:       { type: DataTypes.JSONB, allowNull: true },
}, {
  tableName: 'cards',
  timestamps: false
});

module.exports = Card;
