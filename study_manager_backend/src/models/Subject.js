// src/models/Subject.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Subject = sequelize.define('Subject', {
  subject_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  subject_name: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: {
      notEmpty: { msg: 'subject_name is required' },
      len: { args: [1, 120], msg: 'subject_name is too long' },
    },
  },
  color_code: {
    type: DataTypes.STRING(9), // ví dụ: #RRGGBB hoặc #RRGGBBAA
    allowNull: true,
    defaultValue: '#FFFFFF',
    validate: {
      // chấp nhận #RGB/#RRGGBB/#RRGGBBAA (đơn giản)
      isHexColor(value) {
        if (value == null) return;
        const ok = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value);
        if (!ok) throw new Error('color_code must be hex like #fff or #ffffff');
      },
    },
  },
}, {
  tableName: 'subjects',
  schema: 'public',         // nếu DB bạn ở schema public (thường là vậy)
  timestamps: false,
  indexes: [
    { fields: ['user_id'] },
    { unique: true, fields: ['user_id', 'subject_name'] }, // tránh trùng tên trong cùng user
  ],
});

module.exports = Subject;
