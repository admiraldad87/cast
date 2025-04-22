
CREATE TABLE faqs (
    id SERIAL PRIMARY KEY,
    category VARCHAR(255) NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add permission for FAQ management
INSERT INTO permissions (name, description) 
VALUES ('manage_faqs', 'Ability to manage FAQs');

-- Grant permission to admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE r.name = 'admin' AND p.name = 'manage_faqs';

-- Insert initial FAQ data
INSERT INTO faqs (category, question, answer, "order") VALUES
-- Getting Started
('Getting Started', 'What is Creek Monitor?', 'Creek Monitor is a platform that provides real-time information about creek conditions for fishing and outdoor enthusiasts. It pulls data directly from USGS monitoring stations and displays water levels, flow rates, and other critical information in an easy-to-understand format.', 1),
('Getting Started', 'How do I create an account?', 'Click on the ''Sign Up'' button in the top right corner of the homepage. You''ll need to provide an email address and create a password. Once registered, you can customize your profile, save favorite creeks, and participate in the community.', 2),
('Getting Started', 'Is there a mobile app available?', 'Currently, Creek Monitor is a web application optimized for both desktop and mobile browsers. You can add it to your home screen on mobile devices for quick access.', 3),
('Getting Started', 'How do I navigate the site?', 'The main navigation menu provides access to all key sections: Home, Explore Creeks, Latest Casts (community posts), and your personal sections when logged in. The sidebar contains additional categories like Discovery, Personal, Community, and Resources.', 4),

-- Creek Data & Monitoring
('Creek Data & Monitoring', 'How often is creek data updated?', 'Creek data is updated in real-time from USGS monitoring stations. Most stations update their readings every 15-30 minutes.', 1),
('Creek Data & Monitoring', 'What do the depth and flow measurements mean?', 'Depth (measured in feet) indicates water level, while flow (measured in cubic feet per second or cfs) shows how fast water is moving. These measurements help determine fishing conditions.', 2),
('Creek Data & Monitoring', 'How do I interpret creek conditions?', 'Generally, moderate flow rates and stable water levels are ideal for fishing. Extremely high flows might indicate dangerous conditions, while very low flows could mean difficult fishing conditions.', 3),
('Creek Data & Monitoring', 'Can I get alerts for specific creeks?', 'Yes, by favoriting a creek and enabling notifications, you''ll receive updates about significant changes in water conditions.', 4),

-- Account & Features
('Account & Features', 'What are Bass Coins?', 'Bass Coins are our virtual currency that you can earn by participating in the community. Use them to unlock special features and support content creators.', 1),
('Account & Features', 'How do I favorite a creek?', 'Click the heart icon on any creek card or creek detail page to add it to your favorites. Access your favorite creeks anytime from your profile.', 2),
('Account & Features', 'What are Casts?', 'Casts are user-generated posts about fishing experiences, tips, or creek conditions. Share your own experiences or learn from others in the community.', 3),
('Account & Features', 'How do Collections work?', 'Collections let you organize creeks, casts, and other content into themed groups. Create collections for your favorite fishing spots or specific types of fishing.', 4),

-- Understanding Fishing Conditions
('Understanding Fishing Conditions', 'What''s the best time to fish?', 'The best fishing times vary by season and species. Generally, early morning and evening hours are productive. Check creek conditions and weather forecasts for optimal timing.', 1),
('Understanding Fishing Conditions', 'How do weather conditions affect fishing?', 'Weather impacts water temperature, clarity, and fish behavior. Our platform shows current conditions and forecasts to help you plan your fishing trips.', 2),
('Understanding Fishing Conditions', 'What do the different creek ratings mean?', 'Creek ratings consider factors like water level, flow rate, and historical data to indicate fishing conditions from poor to excellent.', 3),

-- Technical Help
('Technical Help', 'How do I reset my password?', 'Click ''Forgot Password'' on the login page and follow the instructions sent to your email address.', 1),
('Technical Help', 'Why isn''t data showing for a specific creek?', 'This might occur if the USGS station is temporarily offline or undergoing maintenance. Try refreshing the page or check back later.', 2),
('Technical Help', 'How do I report a problem?', 'Use the ''Contact Support'' button at the bottom of this page or email our support team directly.', 3),
('Technical Help', 'Can I use Creek Monitor offline?', 'While some basic features work offline, real-time creek data requires an internet connection.', 4);
