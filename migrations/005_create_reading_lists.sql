CREATE TABLE IF NOT EXISTS reading_lists (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  share_token VARCHAR(64) UNIQUE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reading_list_books (
  reading_list_id INTEGER REFERENCES reading_lists(id),
  book_id INTEGER REFERENCES books(id),
  added_at TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (reading_list_id, book_id)
);
