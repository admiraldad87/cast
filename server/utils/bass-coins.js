/**
 * Bass Coins utility
 * Handles awarding and tracking Bass Coins for user activities
 */

const { db } = require('../db');

/**
 * Award Bass Coins to a user
 * @param {number} userId - The user ID receiving coins
 * @param {string} source - Source of the coins (e.g., 'tutorial_completion', 'cast_creation')
 * @param {number} amount - Amount of coins to award
 * @param {string} description - Description of the transaction
 * @param {number|null} grantedBy - Optional user ID of who granted the coins (for admin awards)
 * @returns {Promise<Object>} Transaction record
 */
async function awardBassCoins(userId, source, amount, description, grantedBy = null) {
  try {
    // First check if the user exists
    const { rows: userCheck } = await db.execute(`
      SELECT id FROM "users" WHERE id = ${userId}
    `);

    if (userCheck.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }

    // Create a transaction record
    const now = new Date().toISOString();
    const { rows } = await db.execute(`
      INSERT INTO "bass_coins_transactions" (
        "userId", 
        "source", 
        "amount", 
        "description", 
        "transactionType",
        "createdAt",
        "grantedBy"
      )
      VALUES (
        ${userId}, 
        '${source}', 
        ${amount}, 
        '${description.replace(/'/g, "''")}', 
        'credit',
        '${now}',
        ${grantedBy ? grantedBy : 'NULL'}
      )
      RETURNING *
    `);

    // Update the user's balance
    await db.execute(`
      INSERT INTO "bass_coins_balance" ("userId", "balance", "updatedAt")
      VALUES (${userId}, ${amount}, '${now}')
      ON CONFLICT ("userId")
      DO UPDATE SET 
        "balance" = "bass_coins_balance"."balance" + ${amount},
        "updatedAt" = '${now}'
    `);

    console.log(`Awarded ${amount} Bass Coins to user ${userId} for ${source}`);
    return rows[0];
  } catch (error) {
    console.error('Error awarding Bass Coins:', error);
    throw error;
  }
}

module.exports = {
  awardBassCoins
};