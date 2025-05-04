/**
 * Bass Coin Service
 * 
 * This service manages bass coins rewards, transactions, and balance calculations
 */

import { db } from '../db';
import { bassCoinsTransactions } from '@db/schema';
import { eq, and, desc, or, sql } from 'drizzle-orm';

export class BassCoinService {
  /**
   * Award Bass Coins to a user
   */
  async awardBassCoin(
    userId: number,
    amount: number,
    transactionType: string = 'earned',
    description: string
  ) {
    try {
      const [transaction] = await db.insert(bassCoinsTransactions).values({
        userId,
        description,
        amount: amount.toString(), // Convert to string for DB storage
        transactionType,
        createdAt: new Date(),
      }).returning();
      
      return transaction;
    } catch (error) {
      console.error('Error awarding Bass Coins:', error);
      throw error;
    }
  }
  
  /**
   * Get user's Bass Coins balance
   */
  async getBalance(userId: number): Promise<number> {
    try {
      const balanceResult = await db.execute(sql`
        SELECT COALESCE(SUM(CASE 
          WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
          WHEN transaction_type = 'spent' THEN -amount::numeric
          ELSE 0
        END), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId}
      `);
      
      // PostgreSQL returns rows, access them safely with fallbacks
      return parseFloat(
        balanceResult.rows && balanceResult.rows[0] ? 
        balanceResult.rows[0].sum || '0' : '0'
      );
    } catch (error) {
      console.error('Error getting bass coins balance:', error);
      return 0; // Default to 0 in case of error
    }
  }
  
  /**
   * Check if user has enough Bass Coins
   */
  async hasEnoughCoins(userId: number, amount: number): Promise<boolean> {
    const balance = await this.getBalance(userId);
    return balance >= amount;
  }
  
  /**
   * Get user's Bass Coins transactions with pagination
   */
  async getTransactions(userId: number, page: number = 1, limit: number = 10): Promise<any[]> {
    try {
      const offset = (page - 1) * limit;
      
      const transactions = await db.select()
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId))
        .orderBy(desc(bassCoinsTransactions.createdAt))
        .limit(limit)
        .offset(offset);
      
      return transactions;
    } catch (error) {
      console.error('Error getting transactions:', error);
      return [];
    }
  }
  
  /**
   * Spend Bass Coins
   */
  async spendCoins(userId: number, amount: number, description: string): Promise<boolean> {
    try {
      // Check if user has enough coins
      const hasEnough = await this.hasEnoughCoins(userId, amount);
      if (!hasEnough) {
        return false;
      }
      
      // Record transaction
      await db.insert(bassCoinsTransactions).values({
        userId,
        amount: amount.toString(),
        transactionType: 'spent',
        description,
        createdAt: new Date()
      });
      
      return true;
    } catch (error) {
      console.error('Error spending coins:', error);
      return false;
    }
  }
  
  /**
   * Refund Bass Coins
   */
  async refundCoins(userId: number, amount: number, description: string): Promise<boolean> {
    try {
      // Record refund transaction
      await db.insert(bassCoinsTransactions).values({
        userId,
        amount: amount.toString(),
        transactionType: 'refunded',
        description: `Refund: ${description}`,
        createdAt: new Date()
      });
      
      return true;
    } catch (error) {
      console.error('Error refunding coins:', error);
      return false;
    }
  }
  
  /**
   * Get total Bass Coins earned by a user
   */
  async getTotalEarned(userId: number): Promise<number> {
    try {
      const result = await db.execute(sql`
        SELECT COALESCE(SUM(amount::numeric), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId} 
        AND (transaction_type = 'awarded' OR transaction_type = 'earned')
      `);
      
      return parseFloat(
        result.rows && result.rows[0] ? 
        result.rows[0].sum || '0' : '0'
      );
    } catch (error) {
      console.error('Error getting total earned:', error);
      return 0;
    }
  }
  
  /**
   * Get total Bass Coins spent by a user
   */
  async getTotalSpent(userId: number): Promise<number> {
    try {
      const result = await db.execute(sql`
        SELECT COALESCE(SUM(amount::numeric), 0) as sum
        FROM bass_coins_transactions
        WHERE user_id = ${userId} AND transaction_type = 'spent'
      `);
      
      return parseFloat(
        result.rows && result.rows[0] ? 
        result.rows[0].sum || '0' : '0'
      );
    } catch (error) {
      console.error('Error getting total spent:', error);
      return 0;
    }
  }
}

// Export a singleton instance
export const bassCoinService = new BassCoinService();