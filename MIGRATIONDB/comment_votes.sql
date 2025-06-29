-- Table: comment_votes
-- Rows: 1

ALTER TABLE comment_votes DISABLE TRIGGER ALL;
TRUNCATE TABLE comment_votes CASCADE;

INSERT INTO comment_votes (id, comment_id, user_id, created_at, vote_type) VALUES (1, 35, 4, '2025-06-19T17:11:52.438Z', 'upvote');

ALTER TABLE comment_votes ENABLE TRIGGER ALL;
