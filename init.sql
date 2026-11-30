-- Create tables for NoteHub application

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  google_id VARCHAR(255) UNIQUE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  picture VARCHAR(500),
  password_hash VARCHAR(255),
  semester VARCHAR(50),
  department VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Notes table
CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  uploader_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  uploader_name VARCHAR(255) NOT NULL,
  subject VARCHAR(100),
  semester VARCHAR(50),
  upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  file_type VARCHAR(20),
  file_size VARCHAR(20),
  verified BOOLEAN DEFAULT FALSE,
  downloads INTEGER DEFAULT 0,
  rating DECIMAL(3,1) DEFAULT 0,
  likes INTEGER DEFAULT 0,
  file_url VARCHAR(500),
  file_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Leaderboard table
CREATE TABLE IF NOT EXISTS leaderboard (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  points INTEGER DEFAULT 0,
  rank INTEGER,
  uploads INTEGER DEFAULT 0,
  badges INTEGER DEFAULT 0,
  verified_notes INTEGER DEFAULT 0,
  collaborations INTEGER DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Messages/Chat table
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  user_name VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  group_name VARCHAR(100) DEFAULT 'General',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User Profile table
CREATE TABLE IF NOT EXISTS user_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  interests TEXT[],
  badges TEXT[],
  verified_notes INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  rank INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Study Groups table
CREATE TABLE IF NOT EXISTS study_groups (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  subject VARCHAR(100),
  creator_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Study Group Members table
CREATE TABLE IF NOT EXISTS study_group_members (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES study_groups(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, user_id)
);

-- Help Requests table
CREATE TABLE IF NOT EXISTS help_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  user_name VARCHAR(255) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'open',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Broadcasts table
CREATE TABLE IF NOT EXISTS broadcasts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  user_name VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_notes_uploader_id ON notes(uploader_id);
CREATE INDEX IF NOT EXISTS idx_notes_verified ON notes(verified);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_group ON messages(group_name);
CREATE INDEX IF NOT EXISTS idx_leaderboard_user_id ON leaderboard(user_id);
CREATE INDEX IF NOT EXISTS idx_study_groups_creator ON study_groups(creator_id);
CREATE INDEX IF NOT EXISTS idx_study_group_members_group ON study_group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_help_requests_status ON help_requests(status);

-- Insert seed data
INSERT INTO users (name, email, semester, department) VALUES 
('Tushar Khandagale', 'tushar@notehub.com', '7th Semester', 'Computer Engineering'),
('Omkar Pokharkar', 'omkar@notehub.com', '7th Semester', 'Computer Engineering'),
('Raj Jadhav', 'raj@notehub.com', '6th Semester', 'Computer Engineering')
ON CONFLICT (email) DO NOTHING;

-- Seed notes (consolidated — no duplicates)
INSERT INTO notes (title, uploader_id, uploader_name, subject, semester, file_type, file_size, verified, downloads, rating, likes, file_name) VALUES
('Data Structures - Complete Notes', (SELECT id FROM users WHERE name = 'Tushar Khandagale' LIMIT 1), 'Tushar Khandagale', 'Computer Science', 'Semester 5', 'PDF', '2.4 MB', TRUE, 156, 4.8, 89, 'data-structures.pdf'),
('Operating Systems Chapter 3', (SELECT id FROM users WHERE name = 'Omkar Pokharkar' LIMIT 1), 'Omkar Pokharkar', 'Computer Science', 'Semester 5', 'PDF', '1.8 MB', TRUE, 124, 4.6, 67, 'os-chapter3.pdf'),
('Database Management Systems - Complete Course', (SELECT id FROM users WHERE name = 'Raj Jadhav' LIMIT 1), 'Raj Jadhav', 'Computer Science', 'Semester 6', 'PDF', '3.2 MB', TRUE, 245, 4.9, 156, 'dbms-complete.pdf'),
('Machine Learning Algorithms', (SELECT id FROM users WHERE name = 'Raj Jadhav' LIMIT 1), 'Raj Jadhav', 'Computer Science', 'Semester 7', 'PDF', '5.6 MB', TRUE, 512, 4.9, 289, 'ml-algorithms.pdf')
ON CONFLICT DO NOTHING;

-- Seed Leaderboard
INSERT INTO leaderboard (user_id, name, points, rank, uploads, badges, verified_notes)
SELECT id, name, 
  CASE 
    WHEN name = 'Tushar Khandagale' THEN 892
    WHEN name = 'Omkar Pokharkar' THEN 765
    WHEN name = 'Raj Jadhav' THEN 698
    ELSE 0
  END,
  CASE 
    WHEN name = 'Tushar Khandagale' THEN 1
    WHEN name = 'Omkar Pokharkar' THEN 2
    WHEN name = 'Raj Jadhav' THEN 3
    ELSE 0
  END,
  CASE 
    WHEN name = 'Tushar Khandagale' THEN 4
    WHEN name = 'Omkar Pokharkar' THEN 2
    WHEN name = 'Raj Jadhav' THEN 1
    ELSE 0
  END,
  CASE 
    WHEN name = 'Tushar Khandagale' THEN 3
    WHEN name = 'Omkar Pokharkar' THEN 2
    WHEN name = 'Raj Jadhav' THEN 1
    ELSE 0
  END,
  CASE 
    WHEN name = 'Tushar Khandagale' THEN 2
    WHEN name = 'Omkar Pokharkar' THEN 1
    WHEN name = 'Raj Jadhav' THEN 1
    ELSE 0
  END
FROM users
WHERE name IN ('Tushar Khandagale', 'Omkar Pokharkar', 'Raj Jadhav')
ON CONFLICT DO NOTHING;

-- Extended Schema Parity Columns & Feature Tables
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_session_token TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS id_card_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_attempts INTEGER DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS department_last_changed TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS year TEXT;

ALTER TABLE notes ADD COLUMN IF NOT EXISTS file_hash TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS course TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS year TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS plagiarism_score INTEGER;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS plagiarism_details TEXT;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS verification_status VARCHAR(50) DEFAULT 'pending';
ALTER TABLE notes ADD COLUMN IF NOT EXISTS ai_verification_score INTEGER;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS verification_details TEXT;

ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS theme_color VARCHAR(50) DEFAULT '#6366f1';
ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS avatar_emoji VARCHAR(20) DEFAULT '📚';
ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS is_private BOOLEAN DEFAULT false;
ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS allow_member_invites BOOLEAN DEFAULT true;
ALTER TABLE study_group_members ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_notes_file_hash ON notes(file_hash);
CREATE INDEX IF NOT EXISTS idx_notes_fulltext_gin ON notes USING gin (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(subject, '') || ' ' || coalesce(description, '')));

CREATE TABLE IF NOT EXISTS note_ratings (
  id SERIAL PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(note_id, user_id)
);

CREATE TABLE IF NOT EXISTS note_shingles (
  id SERIAL PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  shingle_hashes TEXT,
  text_length INTEGER,
  winnow_fingerprints TEXT DEFAULT NULL,
  sentence_hashes TEXT DEFAULT NULL,
  paragraph_fingerprints TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(note_id)
);

CREATE TABLE IF NOT EXISTS chat_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bot_type VARCHAR(50) NOT NULL,
  role VARCHAR(50) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_invites (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  inviter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, invitee_id)
);

CREATE TABLE IF NOT EXISTS group_shared_notes (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  pinned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  pinned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(group_id, note_id)
);

CREATE TABLE IF NOT EXISTS group_goals (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_meets (
  id SERIAL PRIMARY KEY,
  group_id INTEGER NOT NULL REFERENCES study_groups(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  scheduled_at TIMESTAMP NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  meet_type VARCHAR(50) DEFAULT 'study',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS note_likes (
  id SERIAL PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(note_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_user_id_unique ON leaderboard(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_study_groups_name_unique ON study_groups(name);
CREATE UNIQUE INDEX IF NOT EXISTS users_verified_name_key ON users(verified_name) WHERE verified_name IS NOT NULL;

CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS note_embeddings (
  id SERIAL PRIMARY KEY,
  note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  embedding vector(1024),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
