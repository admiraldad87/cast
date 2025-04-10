import { Router } from 'express';
import { randomBytes } from 'crypto';
import { eq, and, isNull, gt } from 'drizzle-orm';
import { db } from '@db';
import { users } from '@db/schema';
import { EmailService } from '../utils/email-service';
import { addHours } from 'date-fns';
import { crypto } from '../jwt-auth';
import { z } from 'zod';

const router = Router();

// Schema for forgot password request
const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

// Schema for reset password request
const resetPasswordSchema = z.object({
  password: z.string().min(6).max(100),
  token: z.string(),
});

/**
 * Password forgot/reset routes
 */

// Request password reset
router.post('/forgot-password', async (req, res) => {
  try {
    // Validate input
    const validationResult = forgotPasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Please provide a valid email address',
        details: validationResult.error.errors
      });
    }

    const { email } = validationResult.data;
    
    // Find user with this email
    const user = await db.query.users.findFirst({
      where: eq(users.email, email)
    });
    
    // Don't reveal if the email exists or not for security reasons
    if (!user) {
      console.log(`Password reset requested for non-existent email: ${email}`);
      return res.json({
        success: true,
        message: 'If your email is registered, you will receive a password reset link.'
      });
    }
    
    // Generate reset token and set expiry (1 hour from now)
    const resetToken = randomBytes(32).toString('hex');
    const expiryDate = addHours(new Date(), 1);
    
    // Update user with reset token
    await db.update(users)
      .set({
        passwordResetToken: resetToken,
        passwordResetExpires: expiryDate
      })
      .where(eq(users.id, user.id));
      
    // Send password reset email
    const emailSent = await EmailService.sendPasswordResetEmail({
      email: user.email,
      username: user.username,
      resetToken
    });
    
    if (!emailSent) {
      console.error(`Failed to send password reset email to ${user.email}`);
    }
    
    res.json({
      success: true,
      message: 'If your email is registered, you will receive a password reset link.'
    });
  } catch (error) {
    console.error('Error processing password reset request:', error);
    res.status(500).json({
      error: 'Server error',
      message: 'An error occurred while processing your request.'
    });
  }
});

// Reset password with token
router.post('/reset-password', async (req, res) => {
  try {
    // Validate input
    const validationResult = resetPasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Please provide a valid password and token',
        details: validationResult.error.errors
      });
    }

    const { password, token } = validationResult.data;
    
    // Find user with this reset token that hasn't expired
    const user = await db.query.users.findFirst({
      where: and(
        eq(users.passwordResetToken, token),
        gt(users.passwordResetExpires as any, new Date())
      )
    });
    
    if (!user) {
      return res.status(400).json({
        error: 'Invalid token',
        message: 'The password reset link is invalid or has expired.'
      });
    }
    
    // Generate password hash
    const hashedPassword = await crypto.hash(password);
    
    // Update user with new password and clear reset token
    await db.update(users)
      .set({
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null
      })
      .where(eq(users.id, user.id));
      
    res.json({
      success: true,
      message: 'Your password has been updated. You can now log in with your new password.'
    });
  } catch (error) {
    console.error('Error processing password reset:', error);
    res.status(500).json({
      error: 'Server error',
      message: 'An error occurred while processing your request.'
    });
  }
});

export default router;