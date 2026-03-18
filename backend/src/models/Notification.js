const { DataTypes } = require('sequelize');
const sequelize     = require('../config/database');

const Notification = sequelize.define('Notification', {
  id: {
    type:         DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey:   true
  },
  execution_id: {
    type:      DataTypes.UUID,
    allowNull: false
  },
  step_id: {
    type:      DataTypes.UUID,
    allowNull: false
  },
  recipient_email: {
    type:      DataTypes.STRING,
    allowNull: true
  },
  recipient_role: {
    type:      DataTypes.STRING,
    allowNull: true
  },
  channel: {
    type:         DataTypes.ENUM('email', 'slack', 'system'),
    defaultValue: 'system'
  },
  subject: {
    type:      DataTypes.STRING,
    allowNull: true
  },
  message: {
    type:      DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type:         DataTypes.ENUM('pending', 'sent', 'failed'),
    defaultValue: 'pending'
  },
  sent_at: {
    type:      DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName:  'notifications',
  timestamps: true,
  createdAt:  'created_at',
  updatedAt:  'updated_at'
});

module.exports = Notification;