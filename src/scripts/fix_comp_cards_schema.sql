-- ============================================================
-- Migration: Fix comp_cards table schema
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Add missing columns (safe to re-run — uses IF NOT EXISTS)
ALTER TABLE public.comp_cards
  ADD COLUMN IF NOT EXISTS name text,
  ADD COLUMN IF NOT EXISTS images text[],
  ADD COLUMN IF NOT EXISTS thumbnail_url text,
  ADD COLUMN IF NOT EXISTS front_layout text,
  ADD COLUMN IF NOT EXISTS back_layout text;

-- Drop the old 'layout' column if it exists (it's been replaced by front_layout/back_layout)
ALTER TABLE public.comp_cards
  DROP COLUMN IF EXISTS layout;

-- Ensure the public read policy exists (needed to load saved cards)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'comp_cards' AND policyname = 'Public can view comp cards'
  ) THEN
    CREATE POLICY "Public can view comp cards"
      ON public.comp_cards FOR SELECT USING (true);
  END IF;
END$$;

-- Verify the final column list
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'comp_cards'
ORDER BY ordinal_position;
