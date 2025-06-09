# Tournament Creator Management System

## Overview
This document outlines the tournament creator management system that allows users to create, manage, and monitor their own tournaments while providing comprehensive payment and communication features.

## Creator Dashboard Features

### Tournament Management
- **Create Tournament**: Full tournament creation with payment options
- **Update Tournament**: Edit tournament details, rules, and settings
- **Cancel Tournament**: Mark tournament as cancelled (preserves data)
- **Delete Tournament**: Remove tournament from public view (data retained for admins)
- **Participant Management**: View registered participants and their details
- **Financial Overview**: Track registration fees and payouts

### Payment Systems

#### Registration Fee Options
1. **PayPal Link**: Creator provides their PayPal.me link for direct payments
2. **Credit Card Processing**: OurCasts processes payments with $1.00 platform fee per registration
3. **Bass Coins**: Allow participants to pay with Bass Coins (all coins go to creator's purse)

#### Payment Flow
- **PayPal**: Direct payment to creator's PayPal account
- **Credit Card**: Platform processes payment, deducts $1.00 fee, transfers remainder to creator
- **Bass Coins**: Immediate transfer from participant to creator's Bass Coin balance

### Discussion Boards

#### Public Discussion
- Open to all users (authenticated required)
- General tournament discussion and announcements
- Creator can moderate and pin important messages

#### Registered Participants Only
- Private discussion board for tournament participants
- Strategy sharing, coordination, and updates
- Real-time messaging with notification system

## Catch Entry Systems

### Entry Methods
1. **Facebook Messenger**: Creator provides FB name, participants use "Message Creator" button
2. **SMS Submission**: Creator provides phone number for text-based submissions
3. **Website Submission**: Built-in photo submission with AI verification

### AI Verification Features
- **Species Identification**: Automatically identify fish species from photos
- **Length Measurement**: Read measurements from catch boards in photos
- **Mouth Position**: Verify proper catch position (closed mouth requirement)
- **Photo Authenticity**: Check for photo manipulation or editing

### Verification Requirements
- Clear photo of entire fish on measuring board
- Visible measurement markings
- Fish mouth must be closed
- Photo must include catch board with clear numbers
- GPS location metadata (optional but recommended)

## Database Schema Updates

### New Tables Required
```sql
-- Tournament discussions
CREATE TABLE tournament_discussions (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER REFERENCES tournaments(id),
  user_id INTEGER REFERENCES users(id),
  message TEXT NOT NULL,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tournament payments
CREATE TABLE tournament_payments (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER REFERENCES tournaments(id),
  user_id INTEGER REFERENCES users(id),
  amount DECIMAL(10,2) NOT NULL,
  platform_fee DECIMAL(10,2) DEFAULT 0,
  payment_method VARCHAR(20) NOT NULL, -- 'paypal', 'credit_card', 'bass_coins'
  payment_status VARCHAR(20) DEFAULT 'pending',
  transaction_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Catch submissions
CREATE TABLE tournament_catches (
  id SERIAL PRIMARY KEY,
  tournament_id INTEGER REFERENCES tournaments(id),
  user_id INTEGER REFERENCES users(id),
  photo_url VARCHAR(255) NOT NULL,
  species VARCHAR(100),
  length_inches DECIMAL(4,2),
  weight_pounds DECIMAL(5,2),
  ai_verified BOOLEAN DEFAULT false,
  ai_confidence DECIMAL(3,2),
  verification_notes TEXT,
  submission_method VARCHAR(20), -- 'website', 'messenger', 'sms'
  created_at TIMESTAMP DEFAULT NOW()
);
```

## API Endpoints

### Creator Management
```
GET /api/tournaments/my-tournaments - Get tournaments created by current user
PUT /api/tournaments/:id/cancel - Cancel tournament (creator only)
DELETE /api/tournaments/:id - Delete tournament (creator only, data retained)
GET /api/tournaments/:id/financials - Get payment overview
POST /api/tournaments/:id/payout - Process creator payout
```

### Discussion Boards
```
GET /api/tournaments/:id/discussions?type=public|private - Get discussions
POST /api/tournaments/:id/discussions - Create new discussion post
PUT /api/tournaments/:id/discussions/:discussionId - Update post (creator/author only)
DELETE /api/tournaments/:id/discussions/:discussionId - Delete post (creator/author only)
```

### Catch Submissions
```
GET /api/tournaments/:id/catches - Get tournament catch submissions
POST /api/tournaments/:id/catches - Submit new catch
PUT /api/tournaments/:id/catches/:catchId/verify - AI verification process
GET /api/tournaments/:id/leaderboard - Get tournament leaderboard
```

## Security Considerations

### Creator Permissions
- Only tournament creators can update/cancel/delete their tournaments
- Admins have override access to all tournaments
- Financial data is restricted to creator and admins only

### Payment Security
- All credit card processing uses secure tokenization
- PayPal payments use official PayPal APIs
- Bass Coin transactions are logged and auditable

### Photo Verification
- All photos are stored securely with unique identifiers
- AI verification results are logged for audit purposes
- Manual review process for disputed catches

## Implementation Priority
1. Creator dashboard and management panel
2. Payment system integration (PayPal, Stripe, Bass Coins)
3. Discussion board system
4. Photo submission and AI verification
5. Real-time notifications and updates