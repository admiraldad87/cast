-- Table: comments
-- Rows: 6

ALTER TABLE comments DISABLE TRIGGER ALL;
TRUNCATE TABLE comments CASCADE;

INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 1, 4, 17, '2025-04-02T02:13:52.986Z', '2025-04-02T02:13:52.986Z', 0, 0, '0.0000', 'Awesome catch!!!
');
INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 2, 4, 21, '2025-04-02T02:18:51.944Z', '2025-04-02T02:18:51.944Z', 0, 0, '0.0000', 'Awesome catch!');
INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 3, 4, 19, '2025-04-02T02:23:24.486Z', '2025-04-02T02:23:24.486Z', 0, 0, '0.0000', 'awesome job!
');
INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 4, 4, 15, '2025-04-02T02:28:09.236Z', '2025-04-02T02:28:09.236Z', 0, 0, '0.0000', 'really awesome!!! ');
INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 5, 4, 8, '2025-04-02T03:36:23.448Z', '2025-04-02T03:36:23.448Z', 0, 0, '0.0000', 'test');
INSERT INTO comments (award_count, id, user_id, cast_id, created_at, updated_at, upvotes, downvotes, sort_score, content) VALUES (0, 6, 4, 24, '2025-04-03T01:18:26.944Z', '2025-04-03T01:18:26.944Z', 0, 0, '0.0000', 'dsfsfsfsdfsdf');

ALTER TABLE comments ENABLE TRIGGER ALL;
