// src/models/User.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcrypt');

const User = sequelize.define('User', {
  // === Khóa chính ===
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  // === Role ===
  role: {
    type: DataTypes.STRING(32),
    allowNull: false,
    defaultValue: 'student',
    validate: {
      isIn: [['student', 'admin', 'teacher']], 
    },
  },

  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      len: [3, 50],
      notEmpty: true,
    },
  },

  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
      notEmpty: true,
    },
  },

  password_hash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  
  fullname: { 
    type: DataTypes.STRING, 
    allowNull: true 
  },

  avatar: { 
    type: DataTypes.TEXT, 
    allowNull: true 
  }, 
  parent_pin: {
  type: DataTypes.STRING,
  allowNull: true, 
},

gender: { 
    type: DataTypes.STRING(10),
    allowNull: true,
    validate: {
      isIn: [['Nam', 'Nữ', 'Khác', 'male', 'female', 'other']], 
    }
  },

  birthdate: { 
    type: DataTypes.DATEONLY, 
    allowNull: true 
  },
phone: { 
    type: DataTypes.STRING(20), 
    allowNull: true,
    // SỬA: Xóa bỏ validate isNumeric: true
    // Lý do: isNumeric chặn chuỗi rỗng và chặn cả dấu "+" (ví dụ +84)
    validate: {
      // Nếu bạn muốn validate số điện thoại, nên dùng regex cho phép dấu +, số và khoảng trắng
      // Hoặc đơn giản là bỏ validate để cho phép lưu chuỗi rỗng
      len: [0, 20] 
    }
  },

  // === Reset mật khẩu ===
  password_reset_token: {
    type: DataTypes.STRING(64),
    allowNull: true,
  },
  password_reset_expires: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'users',
  
  // --- QUAN TRỌNG: Cấu hình này sửa lỗi "column createdAt does not exist" ---
  timestamps: false, 
  // --------------------------------------------------------------------------

  // Hooks: Tự động mã hóa mật khẩu trước khi lưu
  hooks: {
    beforeCreate: async (user) => {
      if (user.password_hash) {
        const salt = await bcrypt.genSalt(10);
        user.password_hash = await bcrypt.hash(user.password_hash, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password_hash')) {
        const salt = await bcrypt.genSalt(10);
        user.password_hash = await bcrypt.hash(user.password_hash, salt);
      }
    }
  }
});

// Method kiểm tra mật khẩu
User.prototype.isValidPassword = async function(password) {
  return await bcrypt.compare(password, this.password_hash);
};

module.exports = User;