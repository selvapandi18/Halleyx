import { v4 as uuidv4 } from 'uuid';
import bcryptjs from 'bcryptjs';
import db from '../utils/db.js';
import logger from '../utils/logger.js';
import { User } from '../types/index.js';
import { createToken } from './middleware/auth.js';

export class AuthService {
  /**
   * Register a new user
   */
  async register(email: string, password: string): Promise<{ user: User; token: string }> {
    // Check if user exists
    const existingUser = await db('users').where('email', email).first();
    if (existingUser) {
      throw new Error('User already exists');
    }

    // Hash password
    const passwordHash = await bcryptjs.hash(password, 10);

    // Create user
    const userId = uuidv4();
    const user: User = {
      id: userId,
      email,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db('users').insert({
      id: userId,
      email,
      password_hash: passwordHash,
      is_active: true,
      created_at: new Date(),
      updated_at: new Date()
    });

    logger.info(`Registered new user ${userId} (${email})`);

    // Create token
    const token = createToken(userId, email);

    return { user, token };
  }

  /**
   * Login a user
   */
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    // Find user
    const dbUser = await db('users').where('email', email).first();
    if (!dbUser) {
      throw new Error('Invalid email or password');
    }

    // Check password
    const passwordMatch = await bcryptjs.compare(password, dbUser.password_hash);
    if (!passwordMatch) {
      throw new Error('Invalid email or password');
    }

    // Create token
    const token = createToken(dbUser.id, dbUser.email);

    const user: User = {
      id: dbUser.id,
      email: dbUser.email,
      is_active: dbUser.is_active,
      created_at: dbUser.created_at,
      updated_at: dbUser.updated_at
    };

    logger.info(`User ${dbUser.id} (${email}) logged in`);

    return { user, token };
  }

  /**
   * Get a user by ID
   */
  async getUser(userId: string): Promise<User> {
    const dbUser = await db('users').where('id', userId).first();
    if (!dbUser) {
      throw new Error('User not found');
    }

    return {
      id: dbUser.id,
      email: dbUser.email,
      is_active: dbUser.is_active,
      created_at: dbUser.created_at,
      updated_at: dbUser.updated_at
    };
  }
}

export const authService = new AuthService();
