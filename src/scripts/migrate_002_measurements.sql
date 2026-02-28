-- Migration 002: Measurements Update
-- Remove sex column and add detailed measurement columns

ALTER TABLE profiles DROP COLUMN IF EXISTS "sex";

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS "weight" TEXT,
ADD COLUMN IF NOT EXISTS "chest" TEXT,
ADD COLUMN IF NOT EXISTS "underbust" TEXT,
ADD COLUMN IF NOT EXISTS "neck" TEXT,
ADD COLUMN IF NOT EXISTS "shoulder" TEXT,
ADD COLUMN IF NOT EXISTS "sleeve" TEXT,
ADD COLUMN IF NOT EXISTS "inseam" TEXT,
ADD COLUMN IF NOT EXISTS "suit_size" TEXT,
ADD COLUMN IF NOT EXISTS "cup_size" TEXT;
