const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Task = sequelize.define('Task', {
  task_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  // Khóa ngoại liên kết tới bảng users
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // Khóa ngoại liên kết tới bảng subjects (có thể không có)
  subject_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  task_title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  task_description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  due_date: {
    type: DataTypes.DATE, // Sequelize sẽ xử lý TIMESTAMPTZ
    allowNull: true
  },
  is_completed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  // Sequelize sẽ tự động quản lý cột createdAt nếu bạn không khai báo
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
    tableName: 'tasks',
    timestamps: true, // Bật timestamps
    createdAt: 'created_at', // Ánh xạ createdAt tới cột 'created_at'
    updatedAt: false // Tắt cột updatedAt nếu bạn không có trong DB
});

module.exports = Task;