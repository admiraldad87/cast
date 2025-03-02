import { calculateCreatorScores } from '../server/scoring';

/**
 * This script runs the creator scoring algorithm to generate 
 * performance metrics for all creators. It updates both the 
 * creator_scoring_history table with new records and updates
 * the internal_rating and content_quality_score fields on creators.
 */
async function main() {
  console.log('Starting creator scoring calculation...');
  try {
    await calculateCreatorScores();
    console.log('Creator scoring calculation completed successfully!');
  } catch (error) {
    console.error('Error in creator scoring calculation:', error);
  }
}

// Run the script
main().catch(console.error);