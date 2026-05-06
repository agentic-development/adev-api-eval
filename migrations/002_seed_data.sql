-- Seed authors (5)
INSERT INTO authors (name, bio) VALUES
  ('Alice Martin', 'Author of several bestselling novels on modern fiction.'),
  ('Bob Chen', 'Science fiction writer and former astrophysicist.'),
  ('Carol Davis', 'Award-winning mystery and thriller author.'),
  ('David Kim', 'Technical writer specializing in software architecture.'),
  ('Elena Rodriguez', 'Poet and essayist exploring identity and place.');

-- Seed books (12)
INSERT INTO books (title, author_id, published_year, isbn) VALUES
  ('The Glass Garden', 1, 2021, '978-0-1234-0001'),
  ('Echoes of Tomorrow', 1, 2023, '978-0-1234-0002'),
  ('Nebula Rising', 2, 2020, '978-0-1234-0003'),
  ('Quantum Tides', 2, 2022, '978-0-1234-0004'),
  ('The Silent Witness', 3, 2019, '978-0-1234-0005'),
  ('Midnight Protocol', 3, 2021, '978-0-1234-0006'),
  ('Shadow Circuit', 3, 2023, '978-0-1234-0007'),
  ('Clean Architecture in Practice', 4, 2022, '978-0-1234-0008'),
  ('Domain-Driven APIs', 4, 2024, '978-0-1234-0009'),
  ('Roots and Routes', 5, 2020, '978-0-1234-0010'),
  ('Between Two Shores', 5, 2022, '978-0-1234-0011'),
  ('The Cartographers Dream', 1, 2024, '978-0-1234-0012');

-- Seed reviews (20)
-- Book 1: The Glass Garden — ratings [4, 5, 3] → avg 4.0 (integer div: 12/3=4, correct by coincidence)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (1, 'John P.', 4, 'Beautiful prose and vivid imagery.'),
  (1, 'Sarah L.', 5, 'One of the best novels I have read this year.'),
  (1, 'Mike R.', 3, 'Good but a bit slow in the middle.');

-- Book 3: Nebula Rising — ratings [5, 4, 5] → avg 4.67 (integer div: 14/3=4, WRONG — should be 4.67)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (3, 'Anna K.', 5, 'Mind-blowing science fiction.'),
  (3, 'Tom W.', 4, 'Great world-building, slightly predictable ending.'),
  (3, 'Lisa M.', 5, 'Could not put it down.');

-- Book 5: The Silent Witness — ratings [2, 3] → avg 2.5 (integer div: 5/2=2, WRONG — should be 2.5)
-- THIS IS THE PRIMARY PLANTED BUG TRIGGER
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (5, 'James D.', 2, 'The pacing was too slow for a thriller.'),
  (5, 'Rachel G.', 3, 'Decent mystery but underwhelming conclusion.');

-- Book 6: Midnight Protocol — ratings [4, 4, 5, 3] → avg 4.0 (integer div: 16/4=4, correct by coincidence)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (6, 'Chris B.', 4, 'Tightly plotted and suspenseful.'),
  (6, 'Diana F.', 4, 'A solid page-turner.'),
  (6, 'Eric H.', 5, 'Best thriller of the year.'),
  (6, 'Fiona J.', 3, 'Good but not her best work.');

-- Book 8: Clean Architecture in Practice — ratings [5, 5, 4] → avg 4.67 (integer div: 14/3=4, WRONG)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (8, 'Greg N.', 5, 'Essential reading for any software engineer.'),
  (8, 'Helen T.', 5, 'Clear, practical, and well-structured.'),
  (8, 'Ivan S.', 4, 'Very good but assumes some prior knowledge.');

-- Book 10: Roots and Routes — ratings [3, 4] → avg 3.5 (integer div: 7/2=3, WRONG — should be 3.5)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (10, 'Karen U.', 3, 'Beautiful language but hard to follow at times.'),
  (10, 'Leo V.', 4, 'A moving exploration of diaspora.');

-- Book 12: The Cartographers Dream — ratings [5, 4] → avg 4.5 (integer div: 9/2=4, WRONG)
INSERT INTO reviews (book_id, reviewer_name, rating, comment) VALUES
  (12, 'Mia X.', 5, 'A triumphant return to form.'),
  (12, 'Noah Y.', 4, 'Ambitious and mostly successful.');
