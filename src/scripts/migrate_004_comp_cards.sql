-- Create comp_cards table
CREATE TABLE IF NOT EXISTS comp_cards (
    uid UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_uid UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    profile_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb, -- Store the profile state at creation time
    images TEXT[] NOT NULL DEFAULT '{}',
    thumbnail_url TEXT,
    aesthetic TEXT,
    front_layout TEXT,
    back_layout TEXT,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE comp_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own comp cards"
    ON comp_cards FOR ALL
    USING (auth.uid() = user_uid);

CREATE POLICY "Public cards are viewable by everyone"
    ON comp_cards FOR SELECT
    USING (is_public = true);
