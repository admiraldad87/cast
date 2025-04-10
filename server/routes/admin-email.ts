import { Router } from 'express';
import { db } from '@db';
import { users } from '@db/schema';
import { eq, sql, and } from 'drizzle-orm';
import { checkPermission } from '../middleware/check-permission';
import EmailService from '../utils/email-service';

const router = Router();

/**
 * Get all users for email targeting
 */
router.get('/users', checkPermission('feature', 'manage-email'), async (req, res) => {
  try {
    const usersList = await db.query.users.findMany({
      orderBy: (users, { asc }) => [asc(users.username)],
      columns: {
        id: true,
        username: true,
        email: true,
        isAdmin: true,
        emailVerified: true,
        createdAt: true,
      }
    });
    
    // Wrap users list in an object with a users property as expected by the frontend
    return res.json({ users: usersList });
  } catch (error) {
    console.error('Error fetching users for email:', error);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * Send emails to targeted users
 */
router.post('/send', checkPermission('feature', 'manage-email'), async (req, res) => {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  try {
    const { subject, recipients, messageType, message, testMode } = req.body;
    
    // Validate required fields
    if (!subject || !recipients || !messageType || !message) {
      return res.status(400).json({ 
        error: 'Missing required fields',
        message: 'Subject, recipients, messageType, and message are required'
      });
    }
    
    // Check if SendGrid is configured
    if (!EmailService.isConfigured()) {
      return res.status(503).json({
        error: 'Email service not configured',
        message: 'SendGrid API key is missing or invalid. Please configure it in the environment variables.'
      });
    }

    // For test mode, we send only to the admin
    if (testMode) {
      if (!req.user.email) {
        return res.status(400).json({
          error: 'Admin email missing',
          message: 'Admin email is required for test mode'
        });
      }
      
      const testResult = await EmailService.sendMassEmail(
        [{ email: req.user.email, username: req.user.username }],
        subject,
        message
      );
      
      return res.json({
        success: testResult.success,
        sentCount: testResult.sentCount,
        failedCount: testResult.failedCount,
        testMode: true,
        message: 'Test email sent successfully'
      });
    }
    
    // Get target recipients based on filter
    let targetUsers: Array<{ id: number, email: string, username: string }> = [];
    
    switch (recipients) {
      case 'all':
        targetUsers = await db
          .select({
            id: users.id,
            email: users.email,
            username: users.username
          })
          .from(users)
          .where(sql`${users.email} IS NOT NULL`);
        break;
        
      case 'verified':
        targetUsers = await db
          .select({
            id: users.id,
            email: users.email,
            username: users.username
          })
          .from(users)
          .where(and(
            sql`${users.email} IS NOT NULL`,
            eq(users.emailVerified, true)
          ));
        break;
        
      case 'unverified':
        targetUsers = await db
          .select({
            id: users.id,
            email: users.email,
            username: users.username
          })
          .from(users)
          .where(and(
            sql`${users.email} IS NOT NULL`,
            eq(users.emailVerified, false)
          ));
        break;
        
      case 'creators':
        targetUsers = await db.execute(sql`
          SELECT u.id, u.email, u.username
          FROM users u
          JOIN creators c ON u.id = c.userId
          WHERE u.email IS NOT NULL
        `).then(result => result.rows as any);
        break;
        
      case 'admins':
        targetUsers = await db
          .select({
            id: users.id,
            email: users.email,
            username: users.username
          })
          .from(users)
          .where(and(
            sql`${users.email} IS NOT NULL`,
            eq(users.isAdmin, true)
          ));
        break;
        
      default:
        return res.status(400).json({ 
          error: 'Invalid recipient type',
          message: 'Recipients must be one of: all, verified, unverified, creators, admins'
        });
    }
    
    // Filter out empty emails
    const validTargets = targetUsers.filter(user => 
      user.email && user.email.includes('@') && user.email.includes('.')
    );
    
    if (validTargets.length === 0) {
      return res.status(400).json({
        error: 'No valid recipients',
        message: 'No users match the selected criteria or have valid email addresses'
      });
    }
    
    // Send the emails
    const emailResult = await EmailService.sendMassEmail(
      validTargets,
      subject,
      message
    );
    
    // Create a record of this email campaign
    // TODO: Add a table to store email campaign history if needed
    
    return res.json({
      success: emailResult.success,
      sentCount: emailResult.sentCount,
      failedCount: emailResult.failedCount,
      totalRecipients: validTargets.length,
      testMode: false,
      message: emailResult.success 
        ? 'Emails sent successfully' 
        : 'Some emails failed to send'
    });
  } catch (error) {
    console.error('Error sending mass email:', error);
    return res.status(500).json({ 
      error: 'Failed to send emails',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

export default router;