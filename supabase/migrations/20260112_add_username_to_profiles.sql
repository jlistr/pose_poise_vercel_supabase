-- Add username column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;

-- Create an index for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

-- Optional: If you want to backfill existing users, you might want to do:
-- UPDATE profiles SET username = LOWER(REPLACE(name, ' ', '')) WHERE username IS NULL;
