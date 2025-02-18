import { sendVerificationEmail } from './email';

async function testEmail() {
  console.log('Starting email test...');
  console.log('SENDGRID_API_KEY present:', !!process.env.SENDGRID_API_KEY);

  try {
    const result = await sendVerificationEmail({
      to: 'test@example.com',
      username: 'testuser',
      verificationToken: 'test-token-123'
    });

    console.log('Email send attempt completed');
    console.log('Success:', result);

    if (!result) {
      console.log('Email sending failed - check logs above for detailed error information');
    }
  } catch (error) {
    console.error('Test email error:', {
      message: error.message,
      stack: error.stack
    });
  }
}

testEmail();