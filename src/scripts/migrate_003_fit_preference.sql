-- Add fit_preference column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS fit_preference TEXT DEFAULT 'universal';

-- Comment on column
COMMENT ON COLUMN profiles.fit_preference IS 'User preference for fit category: menswear, womenswear, or universal';
