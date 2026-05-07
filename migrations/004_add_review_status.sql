ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'approved' NOT NULL;

-- Existing reviews are considered approved by default
-- New reviews will be set to 'pending' by the application
