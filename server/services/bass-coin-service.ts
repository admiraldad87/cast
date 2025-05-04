import { db } from '../db';
import { eq, sum, desc } from 'drizzle-orm';
import { bassCoinsTransactions } from '../../shared/schema';
import { webSocketService } from './websocket-service';
import { notificationService } from './notification-service';

interface CoinTransaction {
  userId: number;
  amount: string;
  description: string;
  type: 'earned' | 'spent' | 'awarded' | 'deducted';
  metadata?: Record<string, any>;
  grantedBy?: number;
}

/**
 * Service for managing Bass Coins transactions
 */
export class BassCoinsService {
  private websocketService: any; // Using any type to resolve type issues
  private notificationService: any; // Using any type to resolve type issues
  
  constructor() {
    this.websocketService = webSocketService;
    this.notificationService = notificationService;
  }
  
  /**
   * Award Bass Coins to a user
   */
  async awardCoins(transaction: CoinTransaction): Promise<void> {
    try {
      // Insert transaction record
      const [result] = await db.insert(bassCoinsTransactions)
        .values({
          userId: transaction.userId,
          amount: transaction.amount,
          description: transaction.description,
          type: transaction.type as any, // Type casting as the enum is not matching
          metadata: transaction.metadata || {},
          grantedBy: transaction.grantedBy
        })
        .returning();
      
      // Get updated balance
      const balance = await this.getUserBalance(transaction.userId);
      
      // Send websocket notification
      this.websocketService.sendToUser(transaction.userId, {
        type: 'bass_coins_update',
        transactionId: result.id,
        amount: transaction.amount,
        description: transaction.description,
        balance,
        transactionType: transaction.type
      });
      
      // Send notification if significant amount
      if (parseFloat(transaction.amount) >= 10) {
        this.notificationService.sendNotification(
          transaction.userId,
          'bass_coins_reward',
          `You've received ${transaction.amount} Bass Coins! ${transaction.description}`,
          {
            amount: transaction.amount,
            description: transaction.description,
            type: transaction.type,
            transactionId: result.id
          }
        );
      }
    } catch (error) {
      console.error('Error awarding Bass Coins:', error);
      throw new Error('Failed to award Bass Coins');
    }
  }
  
  /**
   * Deduct Bass Coins from a user
   */
  async deductCoins(transaction: CoinTransaction): Promise<boolean> {
    try {
      // Check if user has enough balance
      const currentBalance = await this.getUserBalance(transaction.userId);
      const deductAmount = parseFloat(transaction.amount);
      
      if (parseFloat(currentBalance) < deductAmount) {
        return false; // Insufficient funds
      }
      
      // Insert deduction transaction
      const [result] = await db.insert(bassCoinsTransactions)
        .values({
          userId: transaction.userId,
          amount: transaction.amount,
          description: transaction.description,
          type: 'spent', // Override to ensure it's a deduction
          metadata: transaction.metadata || {},
          grantedBy: transaction.grantedBy
        })
        .returning();
      
      // Get updated balance
      const newBalance = await this.getUserBalance(transaction.userId);
      
      // Send websocket notification
      this.websocketService.sendToUser(transaction.userId, {
        type: 'bass_coins_update',
        transactionId: result.id,
        amount: `-${transaction.amount}`,
        description: transaction.description,
        balance: newBalance,
        transactionType: 'spent'
      });
      
      return true;
    } catch (error) {
      console.error('Error deducting Bass Coins:', error);
      throw new Error('Failed to deduct Bass Coins');
    }
  }
  
  /**
   * Refund Bass Coins to a user (for canceled transactions)
   */
  async refundCoins(transaction: CoinTransaction): Promise<void> {
    try {
      // Insert refund transaction
      const [result] = await db.insert(bassCoinsTransactions)
        .values({
          userId: transaction.userId,
          amount: transaction.amount,
          description: transaction.description,
          type: 'earned', // Use 'earned' for refunds as they add back to the balance
          metadata: {
            ...transaction.metadata || {},
            isRefund: true,
            originalTransactionType: 'refunded'
          },
          grantedBy: transaction.grantedBy
        })
        .returning();
      
      // Get updated balance
      const balance = await this.getUserBalance(transaction.userId);
      
      // Send websocket notification
      this.websocketService.sendToUser(transaction.userId, {
        type: 'bass_coins_update',
        transactionId: result.id,
        amount: transaction.amount,
        description: transaction.description,
        balance,
        transactionType: 'refund'
      });
      
      // Send notification
      this.notificationService.sendNotification(
        transaction.userId,
        'bass_coins_refund',
        `${transaction.amount} Bass Coins have been refunded to your account. ${transaction.description}`,
        {
          amount: transaction.amount,
          description: transaction.description,
          transactionId: result.id
        }
      );
    } catch (error) {
      console.error('Error refunding Bass Coins:', error);
      throw new Error('Failed to refund Bass Coins');
    }
  }
  
  /**
   * Get user's current Bass Coins balance
   */
  async getUserBalance(userId: number): Promise<string> {
    try {
      // Calculate balance by summing all transactions
      // Earned/awarded transactions add to balance, spent/deducted subtract
      const result = await db
        .select({
          balance: sum(
            db.case()
              .when(
                eq(bassCoinsTransactions.type, 'earned'),
                db.sql`CAST(${bassCoinsTransactions.amount} AS DECIMAL)`
              )
              .when(
                eq(bassCoinsTransactions.type, 'awarded'),
                db.sql`CAST(${bassCoinsTransactions.amount} AS DECIMAL)`
              )
              .when(
                eq(bassCoinsTransactions.type, 'spent'),
                db.sql`-CAST(${bassCoinsTransactions.amount} AS DECIMAL)`
              )
              .when(
                eq(bassCoinsTransactions.type, 'deducted'),
                db.sql`-CAST(${bassCoinsTransactions.amount} AS DECIMAL)`
              )
              .else(0)
          )
        })
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId));
      
      // Format balance to 2 decimal places
      const balance = result[0]?.balance ?? 0;
      return balance.toFixed(2);
    } catch (error) {
      console.error('Error getting Bass Coins balance:', error);
      return '0.00'; // Default to zero on error
    }
  }
  
  /**
   * Get user's transaction history with pagination
   */
  async getUserTransactions(userId: number, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const offset = (page - 1) * limit;
      
      // Get transactions
      const transactions = await db
        .select()
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId))
        .orderBy(desc(bassCoinsTransactions.createdAt))
        .limit(limit)
        .offset(offset);
      
      // Get total count
      const countResult = await db
        .select({ count: db.fn.count() })
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId));
      
      // Format amounts based on transaction type
      const formattedTransactions = transactions.map(t => ({
        ...t,
        formattedAmount: (t.type === 'spent' || t.type === 'deducted') ? 
          `-${t.amount}` : t.amount
      }));
      
      return {
        data: formattedTransactions,
        pagination: {
          page,
          limit,
          totalItems: Number(countResult[0]?.count ?? 0),
          totalPages: Math.ceil(Number(countResult[0]?.count ?? 0) / limit)
        }
      };
    } catch (error) {
      console.error('Error getting Bass Coins transactions:', error);
      throw new Error('Failed to get Bass Coins transactions');
    }
  }
}

// Create a singleton instance
export const bassCoinsService = new BassCoinsService();