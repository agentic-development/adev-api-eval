-- Add status column to reviews for moderation
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'approved' NOT NULL;

-- Genres table
CREATE TABLE IF NOT EXISTS genres (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL
);

-- Many-to-many: books <-> genres
CREATE TABLE IF NOT EXISTS book_genres (
  genre_id INTEGER REFERENCES genres(id) ON DELETE CASCADE,
  book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
  PRIMARY KEY (genre_id, book_id)
);

-- Reading lists
CREATE TABLE IF NOT EXISTS reading_lists (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  share_token VARCHAR(36) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Many-to-many: reading_lists <-> books
CREATE TABLE IF NOT EXISTS reading_list_books (
  reading_list_id INTEGER REFERENCES reading_lists(id) ON DELETE CASCADE,
  book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
  added_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (reading_list_id, book_id)
);
