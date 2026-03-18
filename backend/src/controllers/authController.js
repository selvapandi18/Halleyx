const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';

const authController = {

  login: async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ 
          error: 'Email and password are required.' 
        });
      }

      const user = await User.findOne({ 
        where: { email: email.toLowerCase().trim() } 
      });

      if (!user) {
        return res.status(401).json({ 
          error: 'Invalid credentials.' 
        });
      }

      if (!user.is_active) {
        return res.status(401).json({ 
          error: 'Account is deactivated.' 
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(401).json({ 
          error: 'Invalid credentials.' 
        });
      }

      await user.update({ last_login: new Date() });

      const token = jwt.sign(
        {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.status(200).json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ error: error.message });
    }
  },

  getMe: async (req, res) => {
    try {
      const user = await User.findByPk(req.user.id, {
        attributes: { exclude: ['password'] }
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      return res.status(200).json(user);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  getAllUsers: async (req, res) => {
    try {
      const users = await User.findAll({
        attributes: { exclude: ['password'] },
        order: [['created_at', 'DESC']]
      });

      return res.status(200).json(users);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  createUser: async (req, res) => {
    try {
      const { name, email, password, role, department } = req.body;

      if (!name || !email || !password || !role) {
        return res.status(400).json({ 
          error: 'Name, email, password and role are required.' 
        });
      }

      const existing = await User.findOne({ 
        where: { email: email.toLowerCase().trim() } 
      });

      if (existing) {
        return res.status(400).json({ 
          error: 'Email already exists.' 
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
        name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role,
        department,
        is_active: true
      });

      return res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department
      });

    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  },

  updateUser: async (req, res) => {
    try {
      const { id } = req.params;
      const { name, department, is_active, password } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const updateData = {};
      if (name) updateData.name = name;
      if (department) updateData.department = department;
      if (is_active !== undefined) updateData.is_active = is_active;
      if (password) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      await user.update(updateData);

      return res.status(200).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        is_active: user.is_active
      });

    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

};

module.exports = authController;
