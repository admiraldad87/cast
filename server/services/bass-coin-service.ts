import { db } from "../db";
import { bassCoinsTransactions } from "../../shared/schema";
import { and, eq, sql, desc, sum } from "drizzle-orm";

export class BassCoinService {
  /**
   * Award Bass Coins to a user
   */
  async awardBassCoin(
    userId: number,
    amount: number,
    type: "earned" | "awarded" | "spent" | "refunded",
    description: string
  ): Promise<void> {
    try {
      // Add Bass Coins transaction
      await db.insert(bassCoinsTransactions).values({
        userId,
        amount,
        type,
        description,
      });
      
      console.log(`${amount} Bass Coins ${type} for user ${userId}: ${description}`);
    } catch (error) {
      console.error("Error awarding Bass Coins:", error);
      throw error;
    }
  }
  
  /**
   * Get user's Bass Coins balance
   */
  async getBalance(userId: number): Promise<number> {
    try {
      // Calculate balance from transactions
      const result = await db
        .select({
          balance: sql<number>`COALESCE(SUM(CASE 
            WHEN ${bassCoinsTransactions.type} = 'earned' THEN ${bassCoinsTransactions.amount}
            WHEN ${bassCoinsTransactions.type} = 'awarded' THEN ${bassCoinsTransactions.amount}
            WHEN ${bassCoinsTransactions.type} = 'refunded' THEN ${bassCoinsTransactions.amount}
            WHEN ${bassCoinsTransactions.type} = 'spent' THEN -${bassCoinsTransactions.amount}
            ELSE 0 
          END), 0)`,
        })
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId));
      
      return result[0]?.balance || 0;
    } catch (error) {
      console.error("Error getting Bass Coins balance:", error);
      return 0;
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
      
      return await db
        .select()
        .from(bassCoinsTransactions)
        .where(eq(bassCoinsTransactions.userId, userId))
        .orderBy(desc(bassCoinsTransactions.createdAt))
        .limit(limit)
        .offset(offset);
    } catch (error) {
      console.error("Error getting Bass Coins transactions:", error);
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
        console.error(`User ${userId} does not have enough Bass Coins to spend ${amount}`);
        return false;
      }
      
      // Add Bass Coins transaction
      await this.awardBassCoin(userId, amount, "spent", description);
      return true;
    } catch (error) {
      console.error("Error spending Bass Coins:", error);
      return false;
    }
  }
  
  /**
   * Refund Bass Coins
   */
  async refundCoins(userId: number, amount: number, description: string): Promise<boolean> {
    try {
      // Add Bass Coins transaction
      await this.awardBassCoin(userId, amount, "refunded", description);
      return true;
    } catch (error) {
      console.error("Error refunding Bass Coins:", error);
      return false;
    }
  }
  
  /**
   * Get total Bass Coins earned by a user
   */
  async getTotalEarned(userId: number): Promise<number> {
    try {
      const result = await db
        .select({
          total: sql<number>`COALESCE(SUM(${bassCoinsTransactions.amount}), 0)`,
        })
        .from(bassCoinsTransactions)
        .where(
          and(
            eq(bassCoinsTransactions.userId, userId),
            eq(bassCoinsTransactions.type, "earned")
          )
        );
      
      return result[0]?.total || 0;
    } catch (error) {
      console.error("Error getting total Bass Coins earned:", error);
      return 0;
    }
  }
  
  /**
   * Get total Bass Coins spent by a user
   */
  async getTotalSpent(userId: number): Promise<number> {
    try {
      const result = await db
        .select({
          total: sql<number>`COALESCE(SUM(${bassCoinsTransactions.amount}), 0)`,
        })
        .from(bassCoinsTransactions)
        .where(
          and(
            eq(bassCoinsTransactions.userId, userId),
            eq(bassCoinsTransactions.type, "spent")
          )
        );
      
      return result[0]?.total || 0;
    } catch (error) {
      console.error("Error getting total Bass Coins spent:", error);
      return 0;
    }
  }
}

// Singleton instance
export const bassCoinService = new BassCoinService();