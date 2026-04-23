-- Migration: Add emotion column to notes table
-- Run this if you get error: column "emotion" of relation "notes" does not exist

ALTER TABLE notes ADD COLUMN IF NOT EXISTS emotion TEXT;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'notes';
