export interface Profile {
  name: string;
  instagram: string;
  height: string;
  weight?: string;
  bust: string;
  chest?: string;
  underbust?: string; // women
  waist: string;
  hips: string;
  neck?: string;     // men
  shoulder?: string;
  sleeve?: string;
  inseam?: string;
  suitSize?: string; // men
  shoeSize: string;
  dressSize?: string; // women
  cupSize?: string;   // women
  hairColor: string;
  eyeColor: string;
  avatar?: string | null;
  careerGoals?: string;
  description?: string;
  userType?: 'Model' | 'Photographer';
  fitPreference?: 'menswear' | 'womenswear' | 'universal';
  // sex?: 'Male' | 'Female'; // REMOVED
  username?: string;
}

export interface SocialStats {
  platform: 'instagram' | 'tiktok';
  username: string;
  followers: number;
  following: number;
  avatarUrl?: string;
}

export interface ImageItem {
  id: string | number;
  url: string;
  vibes?: string[];
  photographer?: string;
  photographerUrl?: string;
  studio?: string;
  studioUrl?: string;
}

export interface Shoot {
  id: string | number;
  name: string;
  images: string[];
  hiddenImages?: string[]; // URLs of hidden images
  vibes: string[];
  photographer?: string;
  photographerUrl?: string;
  studio?: string;
  studioUrl?: string;
  location?: string;
  date?: string; // ISO date string
}

export interface Aesthetic {
  id: string;
  label: string;
  desc: string;
  colors: string[];
  img: string;
}

export interface CardData {
  id?: string;
  name?: string;
  profile: Profile;
  images: string[]; // URLs
  aesthetic: string; // Aesthetic ID
  frontLayout: 'classic' | 'modern' | 'minimal';
  backLayout: 'grid' | 'masonry' | 'triptych' | 'agency' | 'focus' | 'band' | 'quad';
  timestamp: number;
  modelId: string;
  thumbnailUrl?: string;
}
