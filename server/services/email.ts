import { MailService } from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error("SENDGRID_API_KEY environment variable must be set");
}

console.log("Initializing SendGrid with API key starting with:", process.env.SENDGRID_API_KEY.substring(0, 3));

const mailService = new MailService();
mailService.setApiKey(process.env.SENDGRID_API_KEY);

const FROM_EMAIL = 'fishnrepeat@gmail.com';

export interface EmailVerificationParams {
  to: string;
  username: string;
  verificationToken: string;
}

export async function sendVerificationEmail({
  to,
  username,
  verificationToken
}: EmailVerificationParams): Promise<boolean> {
  const verificationUrl = `${process.env.VITE_APP_URL || 'http://localhost:5000'}/verify-email?token=${verificationToken}`;

  const msg = {
    to,
    from: FROM_EMAIL,
    subject: 'Verify Your Current Casts Account',
    html: `
      <div>
        <h2>Welcome to Current Casts, ${username}!</h2>
        <p>Please verify your email address to complete your registration and start earning Bass Coins.</p>
        <p>Click the button below to verify your email:</p>
        <a href="${verificationUrl}" style="display: inline-block; background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Verify Email
        </a>
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p>${verificationUrl}</p>
        <p>This link will expire in 24 hours.</p>
      </div>
    `,
  };

  try {
    console.log('Attempting to send verification email to:', to);
    const [response] = await mailService.send(msg);
    console.log('SendGrid Response:', {
      statusCode: response?.statusCode,
      headers: response?.headers,
      body: response?.body
    });
    return true;
  } catch (error: any) {
    console.error('SendGrid detailed error:', {
      message: error.message,
      response: error.response?.body,
      code: error.code,
      stack: error.stack
    });
    return false;
  }
}