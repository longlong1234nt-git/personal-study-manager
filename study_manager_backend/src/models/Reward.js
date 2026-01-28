const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User'); // Import User để thiết lập quan hệ

const Reward = sequelize.define('Reward', {
  reward_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  title: { // Tên phần thưởng (vd: Xem Tivi)
    type: DataTypes.STRING,
    allowNull: false,
  },
  cost: { // Giá điểm (vd: 500)
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  status: { 
    type: DataTypes.STRING(20),
    defaultValue: 'available', 
    // available: Con chưa đổi
    // pending: Con đã đổi, chờ bố mẹ gật đầu
    // approved: Bố mẹ đã cho phép
  }
}, {
  tableName: 'rewards',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

// Thiết lập quan hệ
Reward.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Reward;