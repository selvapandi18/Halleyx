'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('executions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      workflow_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'workflows',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      workflow_version: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending', 'in_progress', 'completed', 'failed', 'canceled'),
        defaultValue: 'pending'
      },
      data: {
        type: Sequelize.JSON,
        allowNull: true
      },
      logs: {
        type: Sequelize.JSON,
        defaultValue: []
      },
      current_step_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      retries: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      triggered_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      ended_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('NOW()')
      }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('executions');
  }
};