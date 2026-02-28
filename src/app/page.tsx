'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext'; // <-- IMPORT THE HOOK
import { supabase } from '@/lib/supabase';
import { upload } from '@vercel/blob/client'; // Import Vercel Blob Client
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { toast } from "sonner";

import { 
  getProfile, upsertProfile, 
  getPortfolio, upsertPortfolio, 
  getShootsForPortfolio, upsertShoot, deleteShoot,
  getLibrary, upsertImage, deleteImage,
  addImageToShoot,
  createUser,
  getImageByUrl, // Added this
  // @ts-ignore - Assuming this is generated but not yet in d.ts
  getImagesByHash,
  // @ts-ignore - Assuming this is generated but not yet in d.ts
  getCompCards,
  upsertCompCard, // Import added
  // @ts-ignore - Assuming this is generated but not yet in d.ts
  deleteCompCard,
  // @ts-ignore - Assuming this is generated but not yet in d.ts
  deletePortfolio,
  removeImageFromShoot, // Added for D&D
  getActiveDomain
} from '@/lib/data-supabase';
import { v4 as uuidv4 } from 'uuid'; // Need to install uuid? Or use crypto.randomUUID

import { BrandIcon } from '@/components/ui/BrandIcon';
import { Login } from '@/components/auth/Login';
import { Landing } from '@/components/dashboard/Landing';
import { MeasurementForm } from '@/components/wizard/MeasurementForm'; // NEW
import { ProfileForm } from '@/components/wizard/ProfileForm';
import { ImageSelector } from '@/components/wizard/ImageSelector';
import { PortfolioBuilder } from '@/components/wizard/PortfolioBuilder';
import { CardPreview } from '@/components/card/CardPreview';
import { PublicCardView } from '@/components/public/PublicCardView';
import { PortfolioEditor } from '@/components/portfolio/PortfolioEditor';
import { PortfolioRenderer, PortfolioSettings } from '@/components/portfolio/PortfolioRenderer';
import { ProfilePage } from '@/components/ui/ProfileModal';
import { AIEnhancementModal } from '@/components/portfolio/AIEnhancementModal';
import { MetadataUploadModal } from '@/components/ui/MetadataUploadModal';
import { UserMenu } from '@/components/ui/UserMenu';
import { NotificationPanel, Notification } from '@/components/ui/NotificationPanel';
import { ActionDialog, ActionDialogProps } from '@/components/ui/ActionDialog';
import { SettingsModal } from '@/components/ui/SettingsModal';


// Cloud Functions removed - fully migrated to Next.js API Routes and Superspace
import { compressImageForCloud, sleep, copyToClipboard } from '@/lib/utils';
import { ArrowRight, Box, Camera, Frame, Grid, Image as ImageIcon, Layout, Plus, Settings, Share2, Upload, X } from 'lucide-react';
import { Profile, ImageItem, Shoot, CardData } from '@/types';

// Constants
const APP_ID = 'pose-and-poise';

const DEFAULT_PORTFOLIO_SETTINGS: PortfolioSettings = {
  layout: 'grid',
  showHero: true,
  groupByCollection: false
};

const DEFAULT_PROFILE: Profile = {
  name: '', height: '', bust: '', waist: '', hips: '', 
  shoeSize: '', hairColor: '', eyeColor: '', instagram: '',
  userType: 'Model',
  // sex: 'Female' // REMOVED
};


export default function Home() {
  // --- State ---
  const { user, session, loading: authLoading } = useAuth(); // <-- USE THE HOOK
  const [sessionUsername, setSessionUsername] = useState<string | null>(null);
  const [mode, setMode] = useState<'card' | 'portfolio' | 'profile' | 'edit' | null>('card'); // Allow null
  const [step, setStep] = useState(-1); // -1=Login, 0=Landing, 1=Aesthetic, 2=Profile, 3=Builder/Images, 4=AI, 5=Loading, 6=Preview, 7=PortfolioEditor
  
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportFormat, setExportFormat] = useState<'pdf' | 'png' | null>(null);
  const [exportStatus, setExportStatus] = useState<string>("");

  // Upload Interception State
  const [uploadQueue, setUploadQueue] = useState<{ files: File[], context: 'library' | 'shoot' | 'wizard_card', shootId?: string | number } | null>(null);

  // Data State
  const [images, setImages] = useState<ImageItem[]>([]); 
  const [shoots, setShoots] = useState<Shoot[]>([{ id: uuidv4(), name: 'Main Shoot', images: [], vibes: [] }]); 
  const [library, setLibrary] = useState<ImageItem[]>([]); 
  const [savedCards, setSavedCards] = useState<CardData[]>([]); 
  
  // Selection State
  const [selectedAesthetic, setSelectedAesthetic] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [currentCardId, setCurrentCardId] = useState<string | null>(null);
  const [currentCardName, setCurrentCardName] = useState<string>("");
  
  // Dialog State
  const [dialogConfig, setDialogConfig] = useState<Partial<ActionDialogProps>>({ isOpen: false });

  // Public View State
  const [publicCard, setPublicCard] = useState<CardData | null>(null);
  const [publicPortfolio, setPublicPortfolio] = useState<{ settings: PortfolioSettings, shoots: Shoot[], username: string } | null>(null);
  const [isPublicLoading, setIsPublicLoading] = useState(false);

  // Profile Modal State
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // --- Effects ---
  const [portfolioSettings, setPortfolioSettings] = useState<PortfolioSettings | undefined>(undefined);
  const [isPortfolioPublic, setIsPortfolioPublic] = useState(false);
  const [portfolioId, setPortfolioId] = useState<string | null>(null);
  const [customDomain, setCustomDomain] = useState<string | undefined>(undefined);
  
  // AI State
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [recommendedFrontLayout, setRecommendedFrontLayout] = useState<string | undefined>(undefined);
  const [recommendedBackLayout, setRecommendedBackLayout] = useState<string | undefined>(undefined);

  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'general' | 'privacy' | 'data' | 'domains'>('general');

  const handleOpenSettings = (tab: 'general' | 'privacy' | 'data' | 'domains' = 'general') => {
      setSettingsInitialTab(tab);
      setIsSettingsOpen(true);
  };

  // Notification State
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // --- handlers ---

  const handleLogin = async (username: string) => {
     // Auth is handled in Login component or via Supabase Auth State
     setSessionUsername(username);
  };

  const handleAddNotification = async (notification: Omit<Notification, 'id' | 'createdAt'>) => {
    if (!user) return;
    try {
      await supabase.from('notifications').insert({
        user_id: user.id,
        ...notification,
        created_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to add notification:", error);
      toast.error("Could not add notification.");
    }
  };

  const handleRemoveNotification = async (notificationId: string) => {
    if (!user) return;
    try {
      await supabase.from('notifications').delete().eq('id', notificationId).eq('user_id', user.id);
      // The onSnapshot listener will update the state automatically.
    } catch (error) {
      console.error("Failed to remove notification:", error);
      toast.error("Could not remove notification.");
    }
  };

  const isAssetHashInDB = async (hash: string): Promise<boolean> => {
    if (!user) return false;
    try {
      const result = await getImagesByHash({ hash: hash });
      return result.data.images.length > 0;
    } catch (error) {
      console.error("Failed to check asset hash:", JSON.stringify(error, null, 2));
      // Fail open (assume not a duplicate) to not block uploads on DB error
      return false;
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSessionUsername(null);
    setImages([]);
    setLibrary([]);
    setSavedCards([]);
    setSuggestedDomain(null);
    setIsDomainAvailable(false);
    setDomainPrice(null);
    setHasCheckedDomain(false);
    // Step will be set to -1 by the useEffect watching the user state
  };

  const saveToLibrary = async (base64: string, metadata: Partial<ImageItem> = {}, file?: File): Promise<ImageItem | undefined> => {
    console.warn("`saveToLibrary` is deprecated. The new upload flow should be used.");
    return undefined;
  };

  const calculateFileHash = async (file: File): Promise<string> => {
     const buffer = await file.arrayBuffer();
     const hashBuffer = await crypto.subtle.digest('SHA-1', buffer);
     const hashArray = Array.from(new Uint8Array(hashBuffer));
     const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
     return hashHex;
  };

  const deleteFromLibrary = async (docId: string | number) => {
    if (!user) return;
    try {
      // 1. Find image to get URL for blob deletion
      const imageToDelete = library.find(img => String(img.id) === String(docId));
      
      // 2. Delete from Vercel Blob (if URL exists)
      if (imageToDelete?.url) {
          try {
             await fetch(`/api/blobs?url=${encodeURIComponent(imageToDelete.url)}`, { method: 'DELETE' });
          } catch (e) {
             console.error("Failed to delete blob:", e);
             // Proceed to delete from DB even if blob delete fails (avoid orphaned DB records)
          }
      }

      // 3. Delete from Supabase
      await deleteImage({ id: String(docId) });
      
      // 4. Update Local State
      setLibrary(prev => prev.filter(img => String(img.id) !== String(docId)));
      toast.success("Image deleted.");

    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete image.");
    }
  };

  const handleBatchDeleteImages = async (ids: string[]) => {
      if (!user || ids.length === 0) return;
      try {
         // Update Local State Optimistically
         setLibrary(prev => prev.filter(img => !ids.includes(String(img.id))));
         
         // Also remove from any selected "images" state if in wizard
         setImages(prev => prev.filter(img => !ids.includes(String(img.id))));

         // Delete from DB
         await Promise.all(ids.map(id => deleteImage({ id })));
         
         toast.success(`Pruned ${ids.length} images.`);
      } catch (err) {
         console.error("Batch delete failed", err);
         toast.error("Failed to delete some images.");
         // Ideally rollback state here, but simple for now
      }
  };

  const handleRemoveDuplicates = async (indices: number[]) => {
    if (!user) return;
    
    // The list provided to AI was filtered by visibility
    const allVisibleImages = shoots.flatMap(s => s.images.filter(url => !s.hiddenImages?.includes(url)));
    const urlsToRemove = indices.map(i => allVisibleImages[i]).filter(Boolean);
    
    if (urlsToRemove.length === 0) return;

    try {
      // 1. Identify IDs to remove from Library
      const idsToRemove: string[] = library
        .filter(img => urlsToRemove.includes(img.url))
        .map(img => String(img.id));

      // 2. Update local state
      const newLibrary = library.filter(img => !urlsToRemove.includes(img.url));
      const newShoots = shoots.map(s => ({
        ...s,
        images: s.images.filter(url => !urlsToRemove.includes(url))
      }));

      setLibrary(newLibrary);
      setShoots(newShoots);

      // 3. Persist deletions from Library in DB
      await Promise.all(idsToRemove.map(id => deleteImage({ id })));
      
      // 4. Update the portfolio in DB using the local override to avoid state races
      await handlePortfolioUpdate(portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS, newShoots);

      toast.success(`Removed ${urlsToRemove.length} duplicate images.`);
    } catch (err) {
      console.error("Cleanup failed:", err);
      toast.error("Failed to remove some images.");
    }
  };

  const handleApplyAISuggestions = async (heroIndex: number, highlightIndices: number[]) => {
    if (!user) return;
    
    // The list provided to AI was filtered by visibility
    const allVisibleImages = shoots.flatMap(s => s.images.filter(url => !s.hiddenImages?.includes(url)));
    const heroUrl = allVisibleImages[heroIndex];
    const highlightedUrls = highlightIndices.map(i => allVisibleImages[i]).filter(Boolean);

    if (!heroUrl && highlightedUrls.length === 0) return;

    try {
      const newSettings: PortfolioSettings = {
        ...(portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS),
        // Force hero settings on if we have a suggestion
        showHero: true,
        heroImageUrl: heroUrl,
        highlightedImageUrls: highlightedUrls
      };

      setPortfolioSettings(newSettings);
      await handlePortfolioUpdate(newSettings);
      toast.success("Design improvements applied!");
    } catch (err) {
      console.error("Failed to apply suggestions:", err);
      toast.error("Failed to update portfolio.");
    }
  };

  const handleToggleHighlight = (url: string) => {
    setPortfolioSettings(prev => {
      const current = prev || DEFAULT_PORTFOLIO_SETTINGS;
      const highlights = current.highlightedImageUrls || [];
      const newHighlights = highlights.includes(url) 
        ? highlights.filter(u => u !== url)
        : [...highlights, url];
      return { ...current, highlightedImageUrls: newHighlights };
    });
  };

  const handleApplyCuration = async (
    curatedShoots: { name: string; images: string[]; vibes: string[] }[], 
    heroUrl?: string, 
    highlightedUrls?: string[]
  ) => {
    if (!user) return;
    try {
       // 1. Construct new Shoots (generating new IDs)
       const newShoots: Shoot[] = curatedShoots.map(s => ({
          id: crypto.randomUUID(),
          name: s.name,
          images: s.images, // these are URLs from the library
          vibes: s.vibes,
          photographer: '', // TODO: Could lookup from library metadata if we had it mapped
          studio: '',
          date: new Date().toISOString()
       }));

       // 2. Update Settings
       const newSettings: PortfolioSettings = {
         ...(portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS),
         showHero: !!heroUrl,
         heroImageUrl: heroUrl,
         // Ensure we don't lose hero style preference, but maybe default to 'full' for impact
         heroStyle: portfolioSettings?.heroStyle || 'full', 
         highlightedImageUrls: highlightedUrls || []
       };

       // 3. Persist Changes (This is a destructive replacement of shoots)
       // We should delete old shoots from DB to avoid orphans?
       // handlePortfolioUpdate upserts, but doesn't delete missing ones unless we handle it.
       // Current handlePortfolioUpdate expects us to manage state.
       // The DB sync logic in handlePortfolioUpdate iterates `shoots` state. 
       // It doesn't explicitly delete *other* shoots unless we implemented that.
       // Let's rely on the fact that the Portfolio Record links to what we have? 
       // No, Shoots have `portfolio_id` or `uid`.
       // For a proper cleanup, we should delete old shoots.
       
       const oldShootIds = shoots.map(s => String(s.id));
       await Promise.all(oldShootIds.map(id => deleteShoot({ id })));

       setShoots(newShoots);
       setPortfolioSettings(newSettings);
       
       // 4. Save New Configuration
       // We pass the NEW state explicitly to avoid race conditions with React state updates
       await handlePortfolioUpdate(newSettings, newShoots);
       
       toast.success("Portfolio curated successfully!");
       setIsAIModalOpen(false); // Close AI after success
       
       setIsAIModalOpen(false); // Close AI after success
       
       if (mode === 'card') {
          setStep(6);
       } else {
          setMode('portfolio');
          setStep(7);
       }
    } catch (err) {
       console.error("Curation application failed", err);
       toast.error("Failed to apply curation.");
    }
  };

  const handleResetPortfolio = async () => {
    if (!user) return;
    try {
       // 1. Delete all shoots
       const allShoots = shoots; // already have them in state
       await Promise.all(allShoots.map(s => deleteShoot({ id: String(s.id) })));

       // 2. Delete Portfolio Record (so it appears as "New" / "Launch Builder")
       await deletePortfolio({ uid: user.id });

       // 3. Update Local State
       setShoots([{ id: uuidv4(), name: 'Main Shoot', images: [], vibes: [] }]);
       setPortfolioSettings(DEFAULT_PORTFOLIO_SETTINGS);
       setIsPortfolioPublic(false);
       setPortfolioId(null); 

       toast.success("Portfolio completely reset.");
    } catch (err) {
       console.error("Reset failed", err);
       toast.error("Failed to reset portfolio.");
    }
  };

  const handleResetCompCards = async () => {
    if (!user) return;
    try {
      // 1. Fetch all cards (if not already fully synced, better to fetch fresh)
      const result = await getCompCards({ uid: user.id });
      const cards = result.data.compCards;

      if (cards.length === 0) {
        toast.info("No saved cards to delete.");
        return;
      }

      // 2. Delete all
      await Promise.all(cards.map((c: any) => deleteCompCard({ id: c.id })));

      // 3. Update Local State
      setSavedCards([]);
      toast.success(`Deleted ${cards.length} saved designs.`);
    } catch (err) {
       console.error("Clear cards failed", err);
       toast.error("Failed to clear saved designs.");
    }
  };

  const handleClearLibrary = async () => {
     if (!user) return;
     try {
        const allIds = library.map(img => String(img.id));
        if (allIds.length === 0) {
           toast.info("Library is already empty.");
           return;
        }

        // Reuse batch delete logic
        await handleBatchDeleteImages(allIds);
        
        toast.success("Asset Library completely cleared.");
     } catch (err) {
        console.error("Clear library failed", err);
        toast.error("Failed to clear library.");
     }
  };

  // --- Actions ---

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fileHash?: string): Promise<boolean> => {
    if (!e.target.files || e.target.files.length === 0) return false;

    if (!user) {
        toast.error("You must be logged in to upload.");
        return false;
    }

    const file = e.target.files[0];
    const toastId = toast.loading(`Uploading "${file.name}"...`);
    
    try {
      // The hash is now calculated and passed in from the component
      const imageHash = fileHash || await calculateFileHash(file);
      const token = session?.access_token || '';

      // Manually handle filename uniqueness since `addRandomSuffix` is simpler server-side
      // Manually handle filename uniqueness with UUID to absolutely prevent 409 Conflicts
      const uniqueFilename = `${crypto.randomUUID()}-${file.name}`;
      const blob = await upload(uniqueFilename, file, {
        access: 'public',
        handleUploadUrl: `/api/upload?auth=${token}`,
        clientPayload: JSON.stringify({
            userId: user.id,
            imageHash,
            contentType: file.type
        }),
      });

      // --- Optimistic UI Update + Background DB Write ---
      if (blob.url) {
          const downloadURL = blob.url;
          const fileId = crypto.randomUUID();

          // 1. Update UI immediately so image appears without waiting for DB
          setLibrary(prev => [{ id: fileId, url: downloadURL }, ...prev]);

          // 2. Persist to Supabase in background (fire-and-forget)
          upsertImage({
              id: fileId,
              uid: user.id,
              url: downloadURL,
              now: new Date().toISOString()
          }).catch(err => console.error('Background upsertImage failed:', err));
      }
      
      toast.success(`"${file.name}" uploaded successfully.`, { id: toastId });
      return true;

    } catch (error: any) {
      console.error(`Upload failed for ${file.name}:`, error);
      toast.error(error.message || `Upload failed for "${file.name}".`, { id: toastId });
      return false;
    }
  };
  
  // Specific handler for ImageSelector in Wizard (mix of library and new uploads)
  const handleWizardFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadQueue({ 
        files: Array.from(e.target.files), 
        context: 'wizard_card'
      });
      e.target.value = ''; 
    }
  };

  const saveProfile = async (newProfile: Profile) => {
    if (!user) return;
    try {
      setProfile(newProfile);
      // Migrate to Data Connect
      await upsertProfile({
        uid: user.id,
        name: newProfile.name,
        instagram: newProfile.instagram,
        height: newProfile.height,
        bust: newProfile.bust,
        waist: newProfile.waist,
        hips: newProfile.hips,
        shoeSize: newProfile.shoeSize,
        hairColor: newProfile.hairColor,
        eyeColor: newProfile.eyeColor,
        dressSize: newProfile.dressSize || 'Unknown', // Schema required dressSize?
        avatar: newProfile.avatar || null,
        description: newProfile.description || null,
        careerGoals: newProfile.careerGoals || null
      });
      // Legacy Firestore for safety/backup (Optional, removed to force switch)
      // await setDoc(doc(db, 'users', user.id, 'profile', 'data'), newProfile);
    } catch (err) {
      console.error("Profile save error:", err);
    }
  };

  const deleteCard = async (docId: string) => {
     if (!user) return;
     try {
        await deleteCompCard({ id: docId });
     } catch (err) {
        console.error("Error deleting card:", err);
     }
  };

  const runAnalysis = async () => {
    setStep(5); // Loading state
    // await sleep(2000); // Removed artificial delay
    if (mode === 'portfolio') {
      await handlePortfolioUpdate(portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS);
      setStep(7); // Portfolio Output
    } else {
      setStep(6); // Card Output
    }
  };

  const handleMetadataConfirm = async (metadata: Partial<ImageItem>) => {
    if (!uploadQueue || !user) return;

    const { files, context, shootId } = uploadQueue;
    setUploadQueue(null); // Close modal

    // Apply metadata to local state immediately if in shoot context
    if (context === 'shoot' && shootId) {
        setShoots(prev => prev.map(s => {
            if (String(s.id) === String(shootId)) {
                return {
                    ...s,
                    name: (metadata as any).name || s.name,
                    vibes: Array.from(new Set([...(s.vibes || []), ...(metadata.vibes || [])])),
                    photographer: metadata.photographer || s.photographer,
                    photographerUrl: metadata.photographerUrl || s.photographerUrl,
                    studio: metadata.studio || s.studio,
                    studioUrl: metadata.studioUrl || s.studioUrl,
                    date: (metadata as any).date || s.date,
                };
            }
            return s;
        }));
    }

    try {
        const token = session?.access_token || '';
        
        for (const file of files) {
          const toastId = toast.loading(`Uploading "${file.name}"...`);
          try {
            // Check for duplicates (Client-side check)
            const imageHash = await calculateFileHash(file);
            const isDuplicate = await isAssetHashInDB(imageHash);
            
            // If duplicate in library, we still might want to add it to the shoot if not already there?
            // For now, complex duplication logic is risky. Let's assume duplications are skipped for upload
            // but we should still link them if found? 
            // Simplified: If duplicate, skip upload/index, but proceed to link if context is shoot.

            let downloadURL: string | null = null;
            let fileId: string | null = null;

            if (isDuplicate) {
                 toast.info(`"${file.name}" is already in your library. Linking...`, { id: toastId });
                 // Find existing ID? We need getImagesByHash to return ID.
                 // Ideally we'd fetch the existing record here.
                 // For speed/safety in this fix, I'll rely on the user adding from library if it exists.
                 // Or I can query it. 
                 const existingRes = await getImagesByHash({ hash: imageHash });
                 if (existingRes.data.images.length > 0) {
                     downloadURL = existingRes.data.images[0].url;
                     fileId = existingRes.data.images[0].id;
                 }
            } else {
                // Vercel Blob Upload
                const uniqueFilename = `${crypto.randomUUID()}-${file.name}`;
                const blob = await upload(uniqueFilename, file, {
                  access: 'public',
                  handleUploadUrl: `/api/upload?auth=${token}`,
                  clientPayload: JSON.stringify({
                      userId: user.id,
                      imageHash,
                      contentType: file.type
                  })
                });

                if (blob.url) {
                    downloadURL = blob.url;
                    fileId = crypto.randomUUID();

                    // Update UI immediately
                    setLibrary(prev => [{ id: fileId!, url: downloadURL! }, ...prev]);

                    // Persist to Supabase in background (fire-and-forget)
                    upsertImage({
                        id: fileId,
                        uid: user.id,
                        url: downloadURL,
                        now: new Date().toISOString()
                    }).catch(err => console.error('Background upsertImage failed:', err));
                }
            }

            // --- Context Specific Actions ---
            if (downloadURL && fileId) {
                // If Context is Shoot, link it!
                if (context === 'shoot' && shootId) {
                    // 1. Add to Shoot in DB
                    const currentShoot = shoots.find(s => String(s.id) === String(shootId));
                    const nextOrder = currentShoot ? currentShoot.images.length : 0;
                    
                    // CRITICAL: Ensure portfolio and shoot exist in Supabase (RLS & FK Fix)
                    if (currentShoot) {
                        // 1. Ensure Portfolio row exists
                        await upsertPortfolio({
                            id: user.id,
                            uid: user.id,
                            settings: JSON.stringify(portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS),
                            isPublic: isPortfolioPublic,
                            now: new Date().toISOString()
                        });

                        // 2. Ensure Shoot row exists
                        await upsertShoot({
                            id: String(shootId),
                            portfolioId: user.id,
                            name: currentShoot.name,
                            vibes: (currentShoot.vibes || []).join(','),
                            photographer: currentShoot.photographer || '',
                            studio: currentShoot.studio || '',
                            date: currentShoot.date,
                            now: new Date().toISOString()
                        });
                    }

                    await addImageToShoot({
                        shootId: String(shootId),
                        imageId: fileId,
                        order: nextOrder,
                        isVisible: true
                    });

                    // 2. AI Auto-Tagging
                    // Optimistically analyze image for vibes
                    fetch('/api/analyze-image', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({ imageUrl: downloadURL })
                    })
                    .then(res => res.json())
                    .then(data => {
                        if (data.vibes && Array.isArray(data.vibes)) {
                           // Update local state with new vibes
                           setShoots(prev => prev.map(s => {
                               if (String(s.id) === String(shootId)) {
                                   const existing = new Set(s.vibes || []);
                                   data.vibes.forEach((v: string) => existing.add(v));
                                   return { ...s, vibes: Array.from(existing) };
                               }
                               return s;
                           }));
                           
                           // Also update DB asynchronously
                           // We need to fetch the LATEST set of vibes to be safe, but here we just append local result
                           // Ideally call upsertShoot with merged vibes.
                           // For now, let local state drive the UI and assume user hits "Save" later or we auto-save here?
                           // The app seems to sync state via specific actions. 
                           // Let's trigger a meta update if possible or just rely on local state until next save.
                           // Actually, let's toast!
                           toast.success(`AI Link: Tagged as ${data.vibes.join(', ')}`);
                        }
                    })
                    .catch(err => console.error("Auto-tagging failed", err));

                    // 3. Update Local State (Images)
                    setShoots(prev => prev.map(s => {
                        if (String(s.id) === String(shootId)) {
                            // Avoid duplicates in local state
                            if (s.images.includes(downloadURL!)) return s;
                            return { ...s, images: [...s.images, downloadURL!] };
                        }
                        return s;
                    }));
                }

                // If Context is Wizard (Comp Card), add to selected images
                if (context === 'wizard_card') {
                    setImages(prev => [
                        ...prev, 
                        { id: fileId!, url: downloadURL! }
                    ]);
                }

                if (!isDuplicate) {
                    toast.success(`"${file.name}" uploaded.`, { id: toastId });
                } else {
                    toast.success(`"${file.name}" linked.`, { id: toastId });
                }
            }

          } catch (error: any) {
            console.error(`Upload failed for ${file.name}:`, error);
            toast.error(`Failed to upload ${file.name}: ${error.message}`, { id: toastId });
          }
        }
    } catch (authErr) {
        console.error("Auth error during upload:", authErr);
        toast.error("Authentication failed.");
    }
  };

  const handleAddShoot = async () => {
    const newShootId = uuidv4();
    const newShoot = { id: newShootId, name: 'New Set', images: [], vibes: [] };
    setShoots(prev => [...prev, newShoot]);
    
    // Persist immediately to ensure D&D targets exist
    if (user) {
        try {
            await upsertShoot({
                id: newShootId,
                portfolioId: user.id, // User ID is Portfolio ID
                name: 'New Set',
                vibes: '',
                photographer: '',
                studio: '',
                date: '', // Empty date
                now: new Date().toISOString()
            });
            console.log("New shoot persisted:", newShootId);
        } catch (e) {
            console.error("Failed to persist new shoot:", e);
            toast.error("Network error: Could not create shoot.");
        }
    }
  };

  const handleSaveShoot = async (shoot: Shoot) => {
      // 1. Optimistic Update
      setShoots(prev => {
          const exists = prev.some(s => s.id === shoot.id);
          if (exists) {
              return prev.map(s => s.id === shoot.id ? shoot : s);
          } else {
              return [...prev, shoot];
          }
      });

      // 2. Persist to DB
      if (user) {
          try {
              await upsertShoot({
                  id: String(shoot.id),
                  portfolioId: user.id,
                  name: shoot.name,
                  vibes: (shoot.vibes || []).join(','),
                  photographer: shoot.photographer || '',
                  studio: shoot.studio || '',
                  location: shoot.location || '',
                  date: shoot.date || '',
                  now: new Date().toISOString()
              });
              toast.success("Chapter updated.");
          } catch (e) {
              console.error("Failed to save shoot:", e);
              toast.error("Failed to save chapter.");
          }
      }
  };

  const handleAddImagesToShoot = async (shootId: string | number, imageUrls: string[]) => {
    // 1. Optimistic Update
    setShoots(prev => prev.map(s => {
      if (String(s.id) === String(shootId)) {
        // Filter out duplicates if any (optional, but good UX)
        const newImages = imageUrls.filter(url => !s.images.includes(url));
        if (newImages.length === 0) return s;
        return { ...s, images: [...s.images, ...newImages] };
      }
      return s;
    }));
    toast.success(`Allocated ${imageUrls.length} assets to section.`);

    // 2. Background DB Persistence
    if (user) {
        try {
            const addedImages = imageUrls; // In a real scenario, we'd diff against existing, but filtered in setShoots above.
            // However, for DB, strict checking is good.
            
            // We need to resolve IDs for ALL images being added.
            console.log(`[AddImages] Adding ${addedImages.length} images to shoot ${shootId}`);

            await Promise.all(addedImages.map(async (url, index) => {
                 let imageId = library.find(img => img.url === url)?.id;
                 if (!imageId) {
                     imageId = await getImageByUrl({ uid: user.id, url: url });
                 }
                 
                 if (imageId) {
                     await addImageToShoot({
                         shootId: String(shootId),
                         imageId: String(imageId),
                         order: 999, // Append
                         isVisible: true
                     });
                 } else {
                     console.warn(`[AddImages] Could not resolve ID for ${url}`);
                 }
            }));
            console.log("[AddImages] Persistence complete.");
        } catch (e) {
            console.error("Failed to persist added images:", e);
            toast.error("Failed to save some images to the shoot.");
        }
    }
  };

  const handleMoveImage = async (sourceShootId: string | number, destShootId: string | number, imageUrl: string) => {
    if (!user) return;
    
    // 1. Optimistic Update
    const sourceIdStr = String(sourceShootId);
    const destIdStr = String(destShootId);
    
    if (sourceIdStr === destIdStr) return;

    setShoots(prev => prev.map(s => {
       const sId = String(s.id);
       if (sId === sourceIdStr) {
          return { ...s, images: s.images.filter(url => url !== imageUrl) };
       }
       if (sId === destIdStr) {
          // Prevent duplicates
          if (s.images.includes(imageUrl)) return s;
          return { ...s, images: [...s.images, imageUrl] };
       }
       return s;
    }));

    // 2. Background DB Update
    try {
        console.log(`[MoveImage] Starting move for URL: ${imageUrl} from ${sourceIdStr} to ${destIdStr}`);
        
        // Resolve Image ID from URL
        let imageId = library.find(img => img.url === imageUrl)?.id;
        console.log(`[MoveImage] ID from library state: ${imageId}`);
        
        if (!imageId) {
            // Fallback to DB lookup
            console.log(`[MoveImage] Fetching ID from DB for URL...`);
            imageId = await getImageByUrl({ uid: user.id, url: imageUrl });
            console.log(`[MoveImage] ID from DB fetch: ${imageId}`);
        }

        if (!imageId) {
            console.error("[MoveImage] Could not find ID for moved image:", imageUrl);
            throw new Error("Image ID not found");
        }
        
        // Parallel execution for speed
        console.log(`[MoveImage] Executing DB operations...`);
        await Promise.all([
            removeImageFromShoot({ shootId: sourceIdStr, imageId: String(imageId) }),
            addImageToShoot({ 
                shootId: destIdStr, 
                imageId: String(imageId), 
                order: 999, // Append to end
                isVisible: true 
            })
        ]);
        
        console.log("[MoveImage] Moved image successfully in DB");

    } catch (err) {
        console.error("[MoveImage] Failed to move image in DB:", err);
        toast.error("Failed to save move. " + (err as Error).message);
        // Revert state logic could go here
    }
  };

  const handleDeleteShoot = async (shootId: string | number) => {
      if (!user) return;
      try {
          // Optimistic update
          setShoots(prev => prev.filter(s => s.id !== shootId));
          
          const idStr = String(shootId);
          // Only attempt DB delete if it looks like a UUID (persisted)
          if (idStr.length > 10) { 
              await deleteShoot({ id: idStr });
              toast.success("Shoot deleted");
          }
      } catch (err) {
          console.error("Delete shoot failed", err);
          toast.error("Failed to delete shoot");
          // Could revert state here
      }
  };

  const handleShootUpload = (shootId: string | number, e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("handleShootUpload triggered", shootId);
    if (e.target.files && e.target.files.length > 0) {
       console.log("Files selected:", e.target.files.length);
       setUploadQueue({
          files: Array.from(e.target.files).slice(0, 4), 
          context: 'shoot',
          shootId
       });
       e.target.value = '';
    } else {
        console.warn("No files in event target");
    }
  };
 
  const handleUpdateShootName = (shootId: string | number, name: string) => {
    setShoots(prev => prev.map(s => {
      if (s.id === shootId) return { ...s, name };
      return s;
    }));
  };
  
  const handleUpdateShootMeta = (shootId: string | number, field: keyof Shoot, value: string | string[]) => {
    setShoots(prev => prev.map(s => {
      if (s.id === shootId) return { ...s, [field]: value };
      return s;
    }));
  };

  const handleToggleVisibility = async (shootId: string | number, url: string) => {
    setShoots(prev => prev.map(s => {
      if (s.id === shootId) {
        const hidden = s.hiddenImages || [];
        const newHidden = hidden.includes(url) ? hidden.filter(u => u !== url) : [...hidden, url];
        return { ...s, hiddenImages: newHidden };
      }
      return s;
    }));
  };
  
  const handleRemoveImageFromShoot = (shootId: string | number, index: number) => {
    setShoots(prev => prev.map(s => {
      if (s.id === shootId) {
        const newImages = [...s.images];
        newImages.splice(index, 1);
        return { ...s, images: newImages };
      }
      return s;
    }));
  };

  const handleSaveCard = async (name: string, frontLayout: string, backLayout: string) => {
    // Check both shoots (from Curator) and images (from basic upload) for valid content
    const activeImageUrls = shoots.length > 0 
        ? shoots.flatMap(s => s.images) 
        : images.map(i => i.url);

    if (!user || activeImageUrls.length < 1) {
        toast.error("No images available to save card.");
        return;
    }
    
    // Generate Thumbnail
    let thumbnailUrl = '';
    try {
         const frontFace = document.getElementById('export-front');
         if (frontFace) {
             const canvas = await html2canvas(frontFace, { scale: 0.4, useCORS: true, backgroundColor: '#ffffff' });
             thumbnailUrl = canvas.toDataURL('image/jpeg', 0.6);
         }
    } catch (e) {
        console.warn("Context: Thumbnail generation failed", e);
    }
    
    try {
      // Compress selected images for the card record
      const compressedImageUrls = await Promise.all(
        activeImageUrls.map(url => compressImageForCloud(url))
      );

      const sanitizedProfile = {
          name: profile.name || '',
          instagram: profile.instagram || '',
          height: profile.height || '',
          bust: profile.bust || '',
          waist: profile.waist || '',
          hips: profile.hips || '',
          shoeSize: profile.shoeSize || '',
          hairColor: profile.hairColor || '',
          eyeColor: profile.eyeColor || '',
          dressSize: profile.dressSize || 'Unknown',
          avatar: profile.avatar || null
      };

      const newCardId = currentCardId || crypto.randomUUID();

      const cardData: CardData = {
        id: newCardId,
        profile: sanitizedProfile,
        name,
        images: compressedImageUrls,
        aesthetic: selectedAesthetic || 'editorial',
        frontLayout: frontLayout as any,
        backLayout: backLayout as any,
        timestamp: Date.now(),
        modelId: sessionUsername || 'unknown',
        thumbnailUrl
      };

      await upsertCompCard({
          id: newCardId,
          uid: user.id,
          name,
          profile: sanitizedProfile,
          images: compressedImageUrls,
          thumbnailUrl,
          aesthetic: selectedAesthetic || 'editorial',
          frontLayout,
          backLayout
      });
      
      setCurrentCardId(newCardId);
      setCurrentCardName(name); // Sync local name state
      
      // UPDATE LOCAL LIST STATE
      setSavedCards(prev => {
          const exists = prev.find(c => c.id === newCardId);
          if (exists) {
              return prev.map(c => c.id === newCardId ? cardData : c);
          }
          return [cardData, ...prev];
      });

      toast.success("Card Saved to Supabase!");
    } catch (err: any) {
      console.error("Save Error Details:", err);
      // Try to extract useful message
      let msg = err.message || JSON.stringify(err);
      if (msg === "{}" && err.stack) msg = err.stack;
      
      // Handle Supabase/Postgrest error objects specifically if they exist
      const detailedMsg = err.details || err.hint || msg;
      toast.error(`Save failed: ${detailedMsg}`);
    }
  };

  const handlePortfolioUpdate = async (settings: PortfolioSettings, shootsOverride?: Shoot[]) => {
    if (!user) return;
    const activeShoots = shootsOverride || shoots;
    
    // Determine Portfolio ID (User ID is the identifier for the single portfolio)
    const currentPortfolioId = user.id;
    if (!portfolioId) setPortfolioId(currentPortfolioId);

    try {
       // 1. Update Portfolio Record
       await upsertPortfolio({
         id: currentPortfolioId,
         uid: user.id,
         settings: JSON.stringify(settings),
         isPublic: isPortfolioPublic,
         now: new Date().toISOString()
       });

       // 2. Sync Shoots & Images
       // Create a lookup map for Image URLs to IDs from the loaded library
       const urlToId = new Map(library.map(img => [img.url, String(img.id)]));

       for (const shoot of activeShoots) {
          let shootId = String(shoot.id);
          // Ensure shoot ID is UUID compliant if needed (assumed handled by handleAddShoot)

          await upsertShoot({
             id: shootId,
             portfolioId: currentPortfolioId,
             name: shoot.name,
             vibes: shoot.vibes ? shoot.vibes.join(',') : '',
             photographer: shoot.photographer || '',
             studio: shoot.studio || '',
             date: shoot.date || '',
             now: new Date().toISOString()
          });

          // Sync Images for this shoot
          if (shoot.images) {
             for (let i = 0; i < shoot.images.length; i++) {
                const url = shoot.images[i];
                if (!url) continue;
                let imgId = urlToId.get(url);

                 if (!imgId && url) { // Ensure URL is truthy
                    // Check DB first to avoid unique constraint error
                    const existingId = await getImageByUrl({ uid: user.id, url: url });
                    
                    if (existingId) {
                       imgId = existingId;
                    } else {
                       console.warn("Image not found in library or DB, creating new record:", url);
                       imgId = uuidv4();
                       await upsertImage({
                          id: imgId,
                          uid: user.id,
                          url: url,
                          now: new Date().toISOString()
                       });
                    }
                    // Update local map to save DB hits
                    if (imgId) urlToId.set(url, imgId); 
                 }
                 
                 if (!imgId) continue; // Should have been created or found, but safety first for TS

                // Link Image to Shoot
                await addImageToShoot({
                   shootId: shootId,
                   imageId: imgId,
                   order: i,
                   isVisible: !(shoot.hiddenImages?.includes(url))
                });
             }
          }
       }
       
       setPortfolioSettings(settings); // Local state update
       
       // 3. Update Portfolio Settings in Supabase
       await upsertPortfolio({
            uid: portfolioId || user.id,
            settings: JSON.stringify(settings),
            isPublic: isPortfolioPublic
       });

       toast.success("Portfolio Updated");

    } catch (err: any) {
       console.error("Portfolio Update Error Details:", JSON.stringify(err, Object.getOwnPropertyNames(err), 2));
       console.error("Original Error Object:", err);
       toast.error(`Failed to update portfolio: ${err.message || 'Unknown error'}`);
    }
  };

  const handlePortfolioPublish = async (isPublic: boolean) => {
     if (!user) return;
     try {
        await upsertPortfolio({ 
            uid: user.id, 
            isPublic: isPublic,
            settings: portfolioSettings,
            // We should also ensure shoots are saved or that upsertPortfolio handles it?
            // Usually upsertPortfolio updates the portfolio table. Shoots are separate.
            // But Portfolio table has is_public column.
        });

        setIsPortfolioPublic(isPublic);
        // If we need to update shoots as well? No, policy handles visibility based on portfolio.is_public
        
        // Sync local state 
        if (isPublic && !portfolioId) {
             setPortfolioId(user.id);
        }

        toast.success(isPublic ? "Portfolio is Live!" : "Portfolio is now Private.");
     } catch (err) {
        console.error("Publish Error", err);
        toast.error("Failed to change publish status.");
     }
  };

  // --- Effects ---
  useEffect(() => {
    // Load jspdf (optional, could be dynamic import in component)
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.async = true;
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    // This effect now handles routing logic based on auth state
    const params = new URLSearchParams(window.location.search);
    const cardId = params.get('cardId');
    const pId = params.get('portfolioId');
    
    // Persistence params
    const savedStep = params.get('step');
    const savedMode = params.get('mode');

    if (cardId) {
      setStep(100); // Public Card View
    } else if (pId) {
      setStep(101); // Public Portfolio View
    } else if (!authLoading) {
      if (user) {
        // Restore state if available, otherwise default to dashboard
        if (savedStep) {
            setStep(parseInt(savedStep));
            if (savedMode) setMode(savedMode as any);
        } else {
            setStep(0); 
        }
      } else {
        setStep(-1); // Go to login
      }
    }
  }, [user, authLoading]);

  // Sync state to URL for persistence
  useEffect(() => {
    if (!authLoading && user && step >= 0 && step < 100) {
        const url = new URL(window.location.href);
        url.searchParams.set('step', String(step));
        if (mode) {
            url.searchParams.set('mode', mode);
        } else {
            url.searchParams.delete('mode');
        }
        window.history.replaceState({}, '', url.toString());
    }
  }, [step, mode, authLoading, user]);

  useEffect(() => {
    if (step === 100) {
      const cardId = new URLSearchParams(window.location.search).get('cardId');
      if (cardId) {
        setIsPublicLoading(true);
        const fetchCard = async () => {
          try {
            const { data, error } = await supabase.from('comp_cards').select('*').eq('uid', cardId).limit(1).single();
            if (data && !error) {
              setPublicCard({
                id: data.uid,
                name: data.name,
                profile: data.profile_snapshot,
                images: data.images,
                thumbnailUrl: data.thumbnail_url,
                aesthetic: data.aesthetic,
                frontLayout: data.front_layout,
                backLayout: data.back_layout,
                modelId: data.user_uid,
                timestamp: new Date(data.created_at).getTime()
              });
            } else if (error) {
              console.error(error);
            }
          } catch (err: any) {
            console.error(err);
          } finally {
            setIsPublicLoading(false);
          }
        };
        fetchCard();
      }
    } else if (step === 101) {
      const pId = new URLSearchParams(window.location.search).get('portfolioId');
      if (pId) {
        setIsPublicLoading(true);
        Promise.all([
            getPortfolio({ uid: pId }),
            getShootsForPortfolio({ uid: pId })
        ])
          .then(([portfolioRes, shootsRes]) => {
             const portfolios = portfolioRes.data.portfolios;
             if (portfolios && portfolios.length > 0) {
                 const p = portfolios[0];
                 setPublicPortfolio({
                     username: p.username || 'Portfolio',
                     settings: typeof p.settings === 'string' ? JSON.parse(p.settings) : p.settings,
                     shoots: shootsRes.data.shoots || []
                 });
             }
          })
          .catch(err => console.error(err))
          .finally(() => setIsPublicLoading(false));
      }
    }
  }, [step]);


  useEffect(() => {
    if (!user) {
        // Clear state on logout
        setProfile(DEFAULT_PROFILE);
        setLibrary([]);
        setShoots([]);
        setPortfolioSettings(DEFAULT_PORTFOLIO_SETTINGS);
        setSuggestedDomain(null);
        setIsDomainAvailable(false);
        setDomainPrice(null);
        setHasCheckedDomain(false);
        return;
    }
    
    // Load Profile
    const loadProfile = async () => {
      // Reset to defaults before loading to prevent stale data if load fails or is empty
      setProfile(DEFAULT_PROFILE);
      setLibrary([]); // Optional: could show loading state instead
      // setShoots([]); // Keep shoots until loaded? No, safer to clear.
      
      // Reset Domain Check State for new user/profile
      setSuggestedDomain(null);
      setIsDomainAvailable(false);
      setDomainPrice(null);
      setHasCheckedDomain(false);

      try {
        // Ensure User Record Exists in Supabase (Sync Auth -> DB)
        // This prevents FK errors if the DB was reset but Auth persists
        if (user) {
            console.log("createUser Check:", {
                userId: user.id,
                email: user.email,
                isSupabaseUser: !!user.app_metadata
            });
        }
        await createUser({ 
            uid: user.id, 
            email: user.email || `anon-${user.id}@test.com` 
        });

        const response = await getProfile({ uid: user.id });
        if (response.data.profiles.length > 0) {
           const p = response.data.profiles[0];
           setProfile({
              name: p.name,
              instagram: p.instagram || '',
              avatar: p.avatar || undefined,
              height: p.height,
              bust: p.bust,
              waist: p.waist,
              hips: p.hips,
              shoeSize: p.shoe_size,
              hairColor: p.hair_color,
              eyeColor: p.eye_color,
              description: p.description || undefined,
              careerGoals: p.career_goals || undefined,
              // dressSize missing in local Profile type but present in DB?
           });
         } else {
             // New user or empty profile - ensure we are using defaults
             console.log("No profile found for user, creating default via upsert.");
             const initialProfile: Profile = {
                ...DEFAULT_PROFILE,
                name: user.user_metadata?.full_name || user.user_metadata?.name || '',
                username: user.user_metadata?.preferred_username || user.user_metadata?.user_name || user.email?.split('@')[0] || '',
             };
             // Create profile immediately
             upsertProfile({ uid: user.id, ...initialProfile }).catch(err => console.error("Failed to init profile", err));
             
             // Create default portfolio immediately so public link works (even if empty)
             upsertPortfolio({
                 uid: user.id,
                 settings: JSON.stringify(DEFAULT_PORTFOLIO_SETTINGS),
                 isPublic: true, // Default to true or false? If they expect to see it immediately, true.
                 updated_at: new Date().toISOString()
             }).catch(err => console.error("Failed to init portfolio", err));

             setProfile(initialProfile);
             setStep(0); // Land on Dashboard/Landing
         }
      } catch (e) {
         console.warn("Data Connect Profile Load Failed", e);
         // Ensure we don't show previous user's profile on error
         setProfile(DEFAULT_PROFILE);
      }
    };
    loadProfile();

    const loadCompCards = async () => {
        try {
            const res = await getCompCards({ uid: user.id });
            setSavedCards(res.data.compCards);
        } catch (e) {
            console.warn("Comp Cards load failed", e);
        }
    };
    loadCompCards();
    const unsubCards = () => {}; // No-op cleanup for now as we moved to fetch

    // Load Library via Data Connect
    const loadLibrary = async () => {
        try {
           const res = await getLibrary({ uid: user.id });
           setLibrary(res.data.images.map(img => ({
               id: img.id,
               url: img.url,
               // metadata: JSON.parse(img.metadata || '{}') // TODO: Handle metadata parsing if storing as string
           } as ImageItem)));
        } catch (e) {
            console.warn("Library load failed", e);
        }
    };
    loadLibrary();
    // Legacy onSnapshot removed
    /*
    const unsubLibrary = onSnapshot(collection(db, 'artifacts', APP_ID, 'users', user.id, 'library'), (snapshot) => {
      setLibrary(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ImageItem)));
    });
    */

    // Load Portfolio Data
    const loadPortfolio = async () => {
       try {
          // 1. Get Portfolio Settings
          const portRes = await getPortfolio({ uid: user.id });
          if (portRes.data.portfolios.length > 0) {
              const p = portRes.data.portfolios[0];
              if (p.settings) {
                  try {
                      // Handle double stringification or direct object
                      const parsed = typeof p.settings === 'string' ? JSON.parse(p.settings) : p.settings;
                      setPortfolioSettings(parsed);
                  } catch (e) {
                      console.warn("Failed to parse portfolio settings", e);
                  }
              }
              setIsPortfolioPublic(p.is_public || p.isPublic);
              setPortfolioId(p.id);
              
              setIsPortfolioPublic(p.is_public || p.isPublic);
              setPortfolioId(p.id);
              
              // Fetch Active Domain from Domains table (Source of Truth)
              try {
                  const activeDomain = await getActiveDomain(user.id);
                  console.log("[DEBUG] getActiveDomain result:", activeDomain);
                  if (activeDomain) {
                      setCustomDomain(activeDomain);
                  } else {
                      setCustomDomain(undefined);
                  }
              } catch (err) {
                  console.warn("Failed to fetch active domain", err);
              }
              // Legacy Fallback if needed
              /*
              if (p.is_domain_active && p.custom_domain) { ... }
              */
          } else {
             setPortfolioId(null);
          }

          // 2. Get Shoots
          const shootsRes = await getShootsForPortfolio({ uid: user.id });
          if (shootsRes.data.shoots && shootsRes.data.shoots.length > 0) {
              setShoots(shootsRes.data.shoots);
          } else {
              setShoots([{ id: uuidv4(), name: 'Main Shoot', images: [], vibes: [] }]);
          }

       } catch (err) {
          console.warn("Portfolio load failed", err);
       }
    };
    loadPortfolio();

    // Fetch Notifications
    const fetchNotifications = async () => {
      const { data, error } = await supabase.from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (data) {
        const serverNotifications: Notification[] = data.map(n => ({
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.type,
          createdAt: new Date(n.created_at).getTime()
        }));
        setNotifications((prev: Notification[]) => {
          const localPromo = prev.find(n => n.id === 'domain-promo');
          if (localPromo) {
            return [localPromo, ...serverNotifications] as any;
          }
          return serverNotifications as any;
        });
      }
    };
    fetchNotifications();
    const notifChan = supabase.channel('notifications-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        fetchNotifications();
      })
      .subscribe();

    return () => {
      // unsubCards(); // Legacy removed
      supabase.removeChannel(notifChan);
    };
  }, [user]);

  // --- Domain Check Effect ---
  const [suggestedDomain, setSuggestedDomain] = useState<string | null>(null);
  const [isDomainAvailable, setIsDomainAvailable] = useState(false);
  const [domainPrice, setDomainPrice] = useState<number | null>(null);
  const [hasCheckedDomain, setHasCheckedDomain] = useState(false);

  useEffect(() => {
     // We should only check if we haven't checked for THIS profile yet.
     // If profile name changes significantly, we might want to re-check, 
     // but let's stick to one check per session/user load for now.
     if (!profile.name || hasCheckedDomain || customDomain) return;

     const checkDomain = async () => {
        setHasCheckedDomain(true); // Prevent repeated checks
        
        // Robust sanitization: remove spaces/symbols, lowercase
        const sanitized = profile.name.trim().replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (sanitized.length < 3) return;

        const domainName = `${sanitized}.com`;
        
        try {
           const res = await fetch(`/api/domain/check?domain=${domainName}`);
           if (res.ok) {
              const data = await res.json();
              console.log("[Domain Check Debug]", { domainName, results: data.results }); // DEBUG LOG

              if (data.results && data.results.length > 0) {
                 // Check effectively ANY availability match for this base name
                 const match = data.results.find((r: any) => r.domain.toLowerCase() === domainName && r.available);
                 
                 if (match) {
                    console.log("[Domain Check Debug] MATCH FOUND!", match); // DEBUG LOG
                    setSuggestedDomain(match.domain); 
                    setIsDomainAvailable(true);
                    setDomainPrice(match.price);
                    
                    setNotifications(prev => {
                       // Check if already exists so we don't spam
                       if (prev.some(n => n.id === 'domain-promo')) return prev;
                       return [{
                           id: 'domain-promo',
                           title: 'Professional Domain Available',
                           message: `Secure ${match.domain} for your portfolio before someone else claims it.`,
                           type: 'offer',
                           actionUrl: `/domain-search?q=${match.domain}`,
                           createdAt: Date.now()
                       }, ...prev];
                    });
                 } else {
                    console.log("[Domain Check Debug] No available match found.");
                 }
              }
           }
        } catch (e) {
           console.warn("Auto-domain check failed", e);
        }
     };

     // Slight delay to ensure profile is settled
     const timer = setTimeout(checkDomain, 1000);
     return () => clearTimeout(timer);
  }, [profile.name, hasCheckedDomain, customDomain]);


  // --- Rendering ---

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center font-serif text-2xl animate-pulse">
        Authenticating...
      </div>
    );
  }

  if (step === 100) {
    if (isPublicLoading) return <div className="min-h-screen flex items-center justify-center font-serif text-2xl animate-pulse">Retrieving identity...</div>;
    if (!publicCard) return <div className="min-h-screen flex items-center justify-center font-serif text-2xl">Identity not found.</div>;
    return <PublicCardView card={publicCard} />;
  }

  if (step === 101) {
    if (isPublicLoading) return <div className="min-h-screen flex items-center justify-center font-serif text-2xl animate-pulse">Loading portfolio...</div>;
    if (!publicPortfolio) return <div className="min-h-screen flex items-center justify-center font-serif text-2xl">Portfolio not found.</div>;
    return (
       <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
          <div className="text-center pt-12">
             <BrandIcon size={32} className="mx-auto mb-4" />
             <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Portfolio: {publicPortfolio.username}</p>
          </div>
          <div className="px-8 pb-12">
             <PortfolioRenderer 
                shoots={publicPortfolio.shoots} 
                settings={publicPortfolio.settings}
                isPublicView={true}
             />
          </div>
       </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white antialiased">
      <nav className="p-8 flex justify-between items-center border-b border-zinc-50 relative z-20">
        <div className="flex items-center space-x-4 cursor-pointer" onClick={() => setStep(0)}>
          <BrandIcon size={28} />
          <span className="font-serif tracking-[0.3em] text-sm uppercase font-bold">Pose & Poise</span>
        </div>
        {user && (
          <div className="relative flex items-center">
            <UserMenu 
               user={{ 
                   displayName: profile.name || sessionUsername, 
                   email: user.is_anonymous ? 'Guest User' : user.id,
                   photoURL: profile.avatar || null
               }}
               onSignOut={handleLogout}
               onEditProfile={() => {
                   setMode('profile');
                   setStep(99);
               }}
               onOpenSettings={() => setIsSettingsOpen(true)}
               onOpenNotifications={() => setIsNotificationsOpen(prev => !prev)}
               hasNewNotifications={notifications.length > 0}
            />
            {isNotificationsOpen && (
              <div className="absolute top-full right-0 mt-2">
                <NotificationPanel 
                  notifications={notifications}
                  onClose={() => setIsNotificationsOpen(false)}
                  onRemoveNotification={handleRemoveNotification}
                />
              </div>
            )}
          </div>
        )}
      </nav>
      
      <main className="container mx-auto px-8 py-12 relative z-10">
        {uploadQueue && (
           <MetadataUploadModal 
              files={uploadQueue.files}
              onConfirm={handleMetadataConfirm}
              onCancel={() => setUploadQueue(null)}
           />
        )}

        <ActionDialog 
          isOpen={!!dialogConfig.isOpen}
          onClose={() => setDialogConfig({ isOpen: false })}
          onConfirm={dialogConfig.onConfirm || (() => {})}
          title={dialogConfig.title || ''}
          description={dialogConfig.description || ''}
          type={dialogConfig.type}
          confirmText={dialogConfig.confirmText}
          cancelText={dialogConfig.cancelText}
        />

        {step === -1 && <Login onLogin={handleLogin} />}
        
        {step === 0 && user && (
          <Landing 
            username={sessionUsername || ''} 
            uid={user?.id || ''}
            profile={profile}
            library={library} 
            savedCards={savedCards}
            portfolioId={portfolioId}
            shoots={shoots}
            portfolioSettings={portfolioSettings || { layout: 'grid', showHero: true, groupByCollection: false }}
            onBatchDeleteAssets={handleBatchDeleteImages}
            notifications={notifications}
            onRemoveNotification={handleRemoveNotification}
            onAddNotification={handleAddNotification}
            isAssetHashInDB={isAssetHashInDB}
            onAddShoot={handleAddShoot}
            onNavigate={(m) => { setMode(m); setStep(1); }}
            onFileUpload={handleFileUpload}
            onDeleteAsset={deleteFromLibrary}
            onDeleteCard={(id) => {
               if (!user) return;
               setDialogConfig({
                   isOpen: true,
                   title: "Delete Card",
                   description: "Are you sure you want to permanently delete this composite card? This action cannot be undone.",
                   type: 'danger',
                   confirmText: 'Delete Forever',
                   onConfirm: async () => {
                       try {
                          await deleteCompCard({ id });
                          toast.success("Card Deleted");
                          if (currentCardId === id) {
                             setCurrentCardId(null);
                             setCurrentCardName("");
                          }
                       } catch (e) {
                          console.error("Delete failed", e);
                          toast.error("Failed to delete card");
                       }
                   }
               });
            }}
            onOpenCard={(card) => {
              setProfile(card.profile);
              setImages((card.images || []).map((url: string) => ({ id: Math.random(), url })));
              setSelectedAesthetic(card.aesthetic);
              setCurrentCardId(card.id || null);
              setCurrentCardName(card.name || "");
              setMode('card');
              setStep(6);
            }}
             onViewCard={(card) => {
                setPublicCard(card);
                setStep(100); 
             }}
             onEditProfile={() => {
                 setMode('profile');
                 setStep(99); 
             }}
             onOpenPortfolio={() => {
                setMode('portfolio');
                setStep(7);
            }}
            onCuratePortfolio={() => {
                setMode('portfolio');
                if (shoots.length === 0) {
                   setShoots([{ id: uuidv4(), name: 'Main Shoot', images: [], vibes: [] }]);
                }
                setStep(3); 
            }}
            suggestedDomain={suggestedDomain}
            isDomainAvailable={isDomainAvailable}
            domainPrice={domainPrice}
            customDomain={customDomain}
            isPublic={isPortfolioPublic}
          />
        )}
        
        {/* --- WIZARD STEPS --- */}

        {/* STEP 1: Measurements */}
        {step === 1 && (
          <MeasurementForm
            initialProfile={profile}
            onSave={(updatedProfile) => {
              saveProfile({ ...profile, ...updatedProfile });
              setStep(3); // Go to Image / Portfolio Builder
            }}
            onCancel={() => setStep(0)}
          />
        )}

        {/* STEP 3: Content Builder (Curator) */}
        {step === 3 && (
          <PortfolioBuilder
            mode={mode === 'edit' ? 'edit' : 'create'}
            shoots={shoots}
            library={library}
            onBack={() => setStep(1)}
            onAddShoot={() => {
                const newShoot: Shoot = { id: uuidv4(), name: `Shoot ${shoots.length + 1}`, images: [], vibes: [] };
                setShoots([...shoots, newShoot]);
            }}
            onShootUpload={(shootId, e) => {
                 if (e.target.files && e.target.files.length > 0) {
                    setUploadQueue({ 
                        files: Array.from(e.target.files), 
                        context: 'shoot', 
                        shootId: shootId 
                    });
                 }
            }}
            onUpdateShootName={(id, name) => {
                setShoots(shoots.map(s => s.id === id ? { ...s, name } : s));
            }}
            onUpdateShootMeta={(id, field, value) => {
                setShoots(shoots.map(s => s.id === id ? { ...s, [field]: value } : s));
            }}
            onRemoveImage={(id, idx) => {
                setShoots(shoots.map(s => s.id === id ? { ...s, images: s.images.filter((_, i) => i !== idx) } : s));
            }}
            onAddImagesToShoot={(shootId, urls) => {
                setShoots(shoots.map(s => s.id === shootId ? { ...s, images: [...s.images, ...urls] } : s));
            }}
            onNext={() => {
                if (mode === 'card') setStep(6);
                else setStep(4);
            }}
            onDeleteShoot={handleDeleteShoot} 
            onMoveImage={handleMoveImage}
            onOpenAI={() => setIsAIModalOpen(true)}
            highlightedImageUrls={portfolioSettings?.highlightedImageUrls}
            onToggleHighlight={handleToggleHighlight}
            viewMode={mode === 'card' ? 'card' : 'portfolio'}
         />
        )}

        {/* STEP 4: AI Enhancement */}
        {step === 4 && (
          <AIEnhancementModal
            isOpen={true}
            shoots={shoots}
            settings={portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS}
            onClose={() => setStep(3)}
            onApplySuggestions={(hero, high) => {
               handleApplyAISuggestions(hero, high);
               setStep(5);
            }}
            onApplyCuration={handleApplyCuration}
            profile={profile}
            onRemoveDuplicates={handleRemoveDuplicates}
            library={library}
          />
        )}

        {/* STEP 5: Loading */}
        {step === 5 && (
            <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center">
                <BrandIcon size={64} className="mb-8 animate-pulse text-zinc-300" />
                <h2 className="text-4xl font-serif italic mb-4">Curating Narrative...</h2>
                <div className="w-64 h-1 bg-zinc-100 rounded-full overflow-hidden">
                <div className="h-full bg-black animate-progress" />
                </div>
            </div>
        )}

        {/* STEP 6: Card Designer */}
        {step === 6 && (
            <div className="min-h-screen bg-zinc-50 py-12 px-6 flex justify-center">
            <div className="w-full max-w-7xl flex gap-12">
                <div className="flex-1">
                    <div className="flex items-center gap-4 mb-8">
                        <button onClick={() => setStep(3)} className="p-2 hover:bg-zinc-200 rounded-full"><ArrowRight className="rotate-180" /></button>
                        <h2 className="text-2xl font-serif">Card Designer</h2>
                    </div>
                    <CardPreview 
                        cardData={{
                            // Use images from Step 3 (shoots) or fallback
                            images: shoots.length > 0 && shoots[0].images.length > 0 
                                ? shoots.flatMap(s => s.images).map((url, i) => ({ id: `temp-${i}`, url })) 
                                : (images.length > 0 ? images : library.slice(0,4)), 
                            aesthetic: selectedAesthetic || 'minimal',
                            profile: profile,
                            frontLayout: 'classic',
                            backLayout: 'grid',
                            timestamp: Date.now(),
                            modelId: user?.id || ''
                        }}
                        currentCardId={currentCardId}
                        initialName={currentCardName}
                        initialFrontLayout={recommendedFrontLayout}
                        initialBackLayout={recommendedBackLayout}
                        onSave={handleSaveCard}
                        onExport={async (frontLayout, backLayout, filename) => {
                              const frontFace = document.getElementById('export-front');
                              const backFace = document.getElementById('export-back');
                              if (!frontFace || !backFace) {
                                  toast.error("Export elements not found.");
                                  return;
                              }
                              const toastId = toast.loading("Generating High-Res PDF...");
                              try {
                                  const frontCanvas = await html2canvas(frontFace, { scale: 4, useCORS: true, backgroundColor: '#ffffff' });
                                  const backCanvas = await html2canvas(backFace, { scale: 4, useCORS: true, backgroundColor: '#ffffff' });
                                  const pdf = new jsPDF('p', 'mm', [139.7, 215.9]);
                                  const width = pdf.internal.pageSize.getWidth();
                                  const height = pdf.internal.pageSize.getHeight();
                                  pdf.addImage(frontCanvas.toDataURL('image/jpeg', 1.0), 'JPEG', 0, 0, width, height);
                                  pdf.addPage();
                                  pdf.addImage(backCanvas.toDataURL('image/jpeg', 1.0), 'JPEG', 0, 0, width, height);
                                  const safeName = (filename || 'composite-card').replace(/[^a-z0-9]/gi, '_').toLowerCase();
                                  pdf.save(`${safeName}.pdf`);
                                  toast.success("PDF Downloaded", { id: toastId });
                              } catch (e) {
                                  console.error("PDF Fail", e);
                                  toast.error("Failed to generate PDF", { id: toastId });
                              }
                        }}
                        onShare={() => {
                            const url = `${window.location.origin}?cardId=${currentCardId}`;
                            copyToClipboard(url);
                            toast.success("Public URL copied!");
                        }}
                    />
                </div>
            </div>
            </div>
        )}

        {/* STEP 7: Portfolio Editor */}
        {step === 7 && (
          <PortfolioEditor 
            shoots={shoots} 
            initialSettings={portfolioSettings}
            isPublic={isPortfolioPublic}
            username={sessionUsername || 'Model'}
            profile={profile}
            portfolioId={portfolioId}
            onUpdate={handlePortfolioUpdate}
            onPublish={handlePortfolioPublish}
            onSaveShoot={handleSaveShoot} 
            library={library}
            onCurate={() => {
              setMode('edit');
              setStep(3);
            }}
            onBack={() => {
                setMode(null);
                setStep(0);
             }}
             onRemoveDuplicates={handleRemoveDuplicates}
             onApplySuggestions={handleApplyAISuggestions}
             onOpenAI={() => setIsAIModalOpen(true)}
             onOpenDomains={() => handleOpenSettings('domains')}
             customDomain={customDomain}
           />
         )}
      </main>

       {step === 99 && mode === 'profile' && (
            <ProfilePage
               initialProfile={profile} 
               uid={user?.id}
               token={session?.access_token}
               libraryImages={library}
               onSave={async (p: Profile) => { 
                 await saveProfile(p);
               }} 
               onClose={() => setStep(0)}
               settings={portfolioSettings}
               onUpdateSettings={handlePortfolioUpdate}
            />
       )}

       <AIEnhancementModal 
        isOpen={isAIModalOpen} 
        onClose={() => setIsAIModalOpen(false)} 
        shoots={shoots}
        profile={profile}
        settings={portfolioSettings || DEFAULT_PORTFOLIO_SETTINGS}
        onRemoveDuplicates={handleRemoveDuplicates}
        onApplySuggestions={handleApplyAISuggestions}
        onApplyCuration={handleApplyCuration}
        library={library}
      />

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        initialTab={settingsInitialTab}
        onResetPortfolio={handleResetPortfolio}
        onClearCompCards={handleResetCompCards}
        onClearLibrary={handleClearLibrary}
        settings={portfolioSettings}
        customDomain={customDomain}
        onUpdateSettings={handlePortfolioUpdate}
        onSyncLibrary={async () => {
             if (!user) return;
             try {
                 const res = await fetch('/api/blobs');
                 if (!res.ok) throw new Error("Failed to fetch blobs");
                 const blobs = await res.json();
                 
                 const existingUrls = new Set(library.map(img => img.url));
                 let addedCount = 0;

                 for (const blob of blobs) {
                     if (!existingUrls.has(blob.url)) {
                         await upsertImage({
                             id: crypto.randomUUID(),
                             uid: user.id,
                             url: blob.url,
                             now: new Date().toISOString()
                         });
                         addedCount++;
                     }
                 }
                 
                 if (addedCount > 0) {
                     toast.success(`Synced ${addedCount} images from Vercel.`);
                     window.location.reload(); 
                 } else {
                     toast.info("Library is up to date.");
                 }
             } catch (e) {
                 console.error("Sync failed", e);
                 toast.error("Sync failed.");
             }
        }}
      />
    </div> // Closing main div
  );   // Closing Return
} // Closing Function
