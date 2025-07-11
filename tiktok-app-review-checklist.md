# TikTok Developer Console Setup Checklist

## Pre-Review Setup Requirements

### 1. App Basic Information
- [x] **App Name**: OurCasts - Fishing Community & Weather Platform
- [x] **Category**: Lifestyle / Sports & Recreation
- [x] **Description**: Use the detailed description from `tiktok-app-review-description.md`
- [x] **Website URL**: https://ourcasts.com
- [x] **Privacy Policy URL**: https://ourcasts.com/privacy
- [x] **Terms of Service URL**: https://ourcasts.com/terms

### 2. Login Kit Configuration
- [ ] **Enable Login Kit**: Must be turned ON
- [ ] **Add Web Platform**: Configure web platform for login
- [ ] **Redirect URI**: Add exact URL: `https://ourcasts.com/api/auth/tiktok/callback`
- [ ] **Scopes**: Enable `user.info.basic` (read basic profile info)

### 3. App Status & Review
- [ ] **App Status**: Change from "Draft" to "In Review" or "Live"
- [ ] **Submit for Review**: Submit app for TikTok review process
- [ ] **Review Documents**: Upload any required documentation

### 4. Technical Configuration
- [x] **Client Key**: Verify matches environment variable (sbawbkl7kqx79fv06v)
- [x] **Client Secret**: Configured in environment variables
- [x] **Callback URL**: Properly configured in code
- [x] **API Endpoints**: All TikTok v2 API endpoints implemented

### 5. Testing & Verification
- [x] **Authorization URL Generation**: Working correctly
- [x] **Client Key Parameter**: Properly using client_key instead of client_id
- [x] **Callback Handling**: OAuth callback flow implemented
- [x] **Error Handling**: Comprehensive error handling in place

## Common TikTok Review Issues to Avoid

### App Configuration Issues
- ❌ App in "Draft" status (must be "Live" or "In Review")
- ❌ Missing or incorrect redirect URI
- ❌ Login Kit not enabled
- ❌ Wrong scopes requested

### Documentation Issues
- ❌ Vague app description
- ❌ Missing privacy policy
- ❌ Unclear data usage explanation
- ❌ No legitimate business purpose

### Technical Issues
- ❌ Using client_id instead of client_key
- ❌ Wrong API version (must use v2)
- ❌ Broken callback URLs
- ❌ Invalid scope requests

## Review Submission Steps

1. **Complete App Information**
   - Fill in all required fields in Basic Info
   - Upload app icon and screenshots if required
   - Provide comprehensive app description

2. **Configure Login Kit**
   - Enable Login Kit in developer console
   - Add Web platform configuration
   - Set correct redirect URI
   - Enable user.info.basic scope

3. **Submit for Review**
   - Change app status from "Draft" to "In Review"
   - Wait for TikTok review team approval
   - Respond to any reviewer feedback promptly

4. **Post-Approval Testing**
   - Test complete authentication flow
   - Verify user profile data retrieval
   - Confirm integration with OurCasts platform

## Expected Timeline
- **Review Process**: 1-2 weeks typically
- **Response Required**: Within 48 hours for reviewer questions
- **Go Live**: Immediate after approval

## Support Contacts
- **TikTok Developer Support**: Use developer console support system
- **OurCasts Technical**: Available for implementation questions