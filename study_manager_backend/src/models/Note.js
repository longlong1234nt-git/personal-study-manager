const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Note = sequelize.define('Note', {
  note_id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  task_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  note_content: {
    type: DataTypes.TEXT
  }
}, {
    tableName: 'notes',
    timestamps: true, // Bật timestamps
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

module.exports = Note;