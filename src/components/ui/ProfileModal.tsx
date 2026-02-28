import React, { useState, useEffect } from 'react';
import { Camera, Instagram, Upload, ArrowLeft, Loader2, Sparkles, User, Ruler, Grid, X, Globe } from 'lucide-react';
import { upload } from '@vercel/blob/client';

import { Profile, ImageItem } from '@/types';
import { toast } from 'sonner';

interface ProfilePageProps { // Renamed from ProfileModalProps
  initialProfile: Profile;
  uid?: string;
  token?: string;
  libraryImages?: ImageItem[];
  onSave: (profile: Profile) => Promise<void> | void;
  onClose: () => void;
  settings?: any;
  onUpdateSettings?: (settings: any) => Promise<void>;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ initialProfile, uid, token, libraryImages = [], onSave, onClose }) => { // Renamed from ProfileModal
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [isGenerating, setIsGenerating] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(initialProfile.avatar || null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  useEffect(() => {
    console.log("ProfilePage Received:", initialProfile);
    setProfile(initialProfile);
    if (initialProfile.avatar) {
        setPreviewAvatar(initialProfile.avatar);
    }
  }, [initialProfile]);

  const handleChange = (field: keyof Profile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
    setIsSaved(false);
  };

  const handleGenerateBio = async () => {
    if (libraryImages.length === 0) {
        toast.error("Upload images to your library first for AI analysis.");
        return;
    }
    
    setIsGenerating(true);
    const toastId = toast.loading("AI is crafting your story...");
    
    try {
       const res = await fetch('/api/generate-bio', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
               imageUrls: libraryImages.map(i => i.url),
               profile: profile
           })
       });

      if (!res.ok) {
           const errData = await res.json().catch(() => ({}));
           throw new Error(errData.error || "Failed to generate");
       }
       
       const data = await res.json();
       if (data.bio) {
           handleChange('description', data.bio);
           toast.success("Bio Generated!", { id: toastId });
       }
    } catch (e: any) {
       console.error(e);
       toast.error(e.message || "AI Generation failed", { id: toastId });
    } finally {
       setIsGenerating(false);
    }
  };

  const handleSave = async () => { 
    setIsSaving(true);
    let finalProfile = { ...profile };
    
    try {
        if (avatarFile && uid) {
            if (!token) {
                throw new Error("Authentication token missing. Please refresh.");
            }

            // Replaced Firebase Storage with Vercel Blob
            // Manually handle filename uniqueness
            const uniqueFilename = `${crypto.randomUUID()}-${avatarFile.name}`;
            
            const blob = await upload(uniqueFilename, avatarFile, {
                access: 'public',
                handleUploadUrl: `/api/upload?auth=${token}`,
                clientPayload: JSON.stringify({
                    userId: uid,
                    imageHash: 'avatar', // Optional or specific string
                    contentType: avatarFile.type
                })
            });

            finalProfile.avatar = blob.url;
        } else if (previewAvatar && !avatarFile) {
            // Keep existing avatar URL
            finalProfile.avatar = previewAvatar;
        }

        await onSave(finalProfile);
        setIsSaving(false);
        setIsSaved(true);
        toast.success("Profile saved successfully");
    } catch (error: any) {
        console.error("Save failed:", error);
        toast.error(error.message || "Failed to save profile.");
        setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white pb-20">
       {/* Header */}
       <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100 px-6 py-4 flex items-center justify-between">
          <div /> {/* Spacer since we removed the left content */}
          <div className="flex items-center gap-2">
              <button 
                 onClick={handleSave}
                 disabled={isSaving || isGenerating}
                 className="bg-white border border-zinc-200 text-black px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-zinc-50 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                 {isSaving && <Loader2 className="animate-spin" size={14} />}
                 Save
              </button>
              <button 
                 onClick={async () => { await handleSave(); onClose(); }}
                 disabled={isSaving || isGenerating}
                 className="bg-black text-white px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50 transition-all shadow-lg flex items-center gap-2"
              >
                 {isSaving ? 'Saving...' : 'Save & Close'}
              </button>
          </div>
       </header>

       <div className="max-w-3xl mx-auto px-6 pt-12 space-y-12">
           {/* Identity */}
           <div className="flex flex-col items-center mb-6">
              <div className="relative w-24 h-24 rounded-full bg-zinc-100 overflow-hidden group shadow-inner">
                {previewAvatar ? (
                    <img src={previewAvatar} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-300">
                        <User size={32} />
                    </div>
                )}
                <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-10">
                    <Camera className="text-white" size={20} />
                    <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                            if (e.target.files?.[0]) {
                                const file = e.target.files[0];
                                setAvatarFile(file);
                                const reader = new FileReader();
                                reader.onload = (ev) => setPreviewAvatar(ev.target?.result as string);
                                reader.readAsDataURL(file);
                            }
                        }}
                    />
                </label>
              </div>

              {/* Default Avatars */}
              <div className="flex justify-center gap-3 mt-4">
                 {[1, 2, 3, 4, 5].map((num) => (
                    <button 
                       key={num}
                       onClick={() => {
                          const url = `/avatars/avatar-${num}.png`;
                          setPreviewAvatar(url);
                          setProfile(prev => ({ ...prev, avatar: url }));
                          setAvatarFile(null); // Clear file input since we selected a default
                       }}
                       className="w-10 h-10 rounded-full overflow-hidden border-2 border-transparent hover:border-black hover:scale-110 transition-all focus:outline-none focus:ring-2 focus:ring-black focus:border-white relative group"
                       title={`Default Avatar ${num}`}
                    >
                       <img src={`/avatars/avatar-${num}.png`} className="w-full h-full object-cover" />
                    </button>
                 ))}
              </div>
              <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 mt-2">Profile Photo</p>
              
              {libraryImages.length > 0 && (
                 <button 
                   onClick={() => setIsLibraryOpen(true)}
                   className="mt-2 text-[10px] font-bold uppercase tracking-wider text-indigo-500 hover:text-indigo-600 flex items-center gap-1 transition-colors"
                 >
                    <Grid size={12} /> Select from Library
                 </button>
              )}
           </div>

           {/* Library Selection Modal */}
           {isLibraryOpen && (
              <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center animate-in fade-in duration-200">
                 <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col shadow-2xl m-4">
                    <div className="p-6 border-b border-zinc-100 flex justify-between items-center bg-white sticky top-0 z-10">
                       <h3 className="text-lg font-serif">Select Profile Photo</h3>
                       <button onClick={() => setIsLibraryOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                          <X size={18} />
                       </button>
                    </div>
                    <div className="p-6 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-4">
                       {libraryImages.map((img) => (
                          <button
                             key={img.id}
                             onClick={() => {
                                setPreviewAvatar(img.url);
                                setAvatarFile(null); // Clear any file upload
                                setProfile(prev => ({ ...prev, avatar: img.url })); // Optimistic update
                                setIsLibraryOpen(false);
                             }}
                             className="aspect-square rounded-xl overflow-hidden relative group border-2 border-transparent hover:border-black focus:border-black transition-all"
                          >
                             <img src={img.url} className="w-full h-full object-cover" />
                             <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                          </button>
                       ))}
                    </div>
                 </div>
              </div>
           )}

            <div className="space-y-4">
              {/* Role Selector */}
               <div className="bg-zinc-50 p-1 rounded-xl flex items-center relative gap-1 border border-zinc-100">
                  <button 
                    onClick={() => handleChange('userType', 'Model')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${(!profile.userType || profile.userType === 'Model') ? 'bg-white shadow-sm text-black' : 'text-zinc-400 hover:text-black'}`}
                  >
                     Model
                  </button>
                  <button 
                    onClick={() => handleChange('userType', 'Photographer')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${profile.userType === 'Photographer' ? 'bg-white shadow-sm text-black' : 'text-zinc-400 hover:text-black'}`}
                  >
                     Photographer
                  </button>
               </div>

               <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
                  <User size={12} /> Identity
               </h4>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Sex Selector */}
                  {/* Sex Selector REMOVED */}

                  <div className="space-y-2">
                    <div className="flex justify-between items-end">
                      <label className="text-xs font-bold text-zinc-500">Professional Name</label>
                      {profile.name && profile.name.trim().length >= 3 && (
                        <a 
                          href={`/domain-search?q=${profile.name.trim().replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}.com`}
                          className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 hover:text-indigo-600 flex items-center gap-1 transition-colors"
                        >
                          <Globe size={10} /> Check Availability
                        </a>
                      )}
                    </div>
                    <input 
                       value={profile.name}
                       onChange={(e) => handleChange('name', e.target.value)}
                       className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/5 uppercase tracking-wide placeholder-zinc-300"
                       placeholder="JANA ELISE LISTER"
                    />
                    <div className="flex items-center gap-1.5 px-1">
                      <Sparkles size={10} className="text-zinc-300" />
                      <p className="text-[9px] text-zinc-400 font-medium leading-tight italic">
                        System automatically monitors domain availability for your brand.
                      </p>
                    </div>
                  </div>
                 <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500">Instagram Handle</label>
                    <div className="relative">
                       <Instagram size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                       <input 
                          value={profile.instagram}
                          onChange={(e) => handleChange('instagram', e.target.value)}
                          className="w-full bg-zinc-50 border border-zinc-100 rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/5 placeholder-zinc-300"
                          placeholder="@username"
                       />
                    </div>
                 </div>
              </div>
           </div>

           {/* Measurements */}
           <div className="space-y-4">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
                 <Ruler size={12} /> Measurements
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                 {[
                    { label: 'Height', key: 'height' },
                    { label: 'Bust', key: 'bust' },
                    { label: 'Waist', key: 'waist' },
                    { label: 'Hips', key: 'hips' },
                    { label: 'Shoe', key: 'shoeSize' },
                    { label: 'Hair', key: 'hairColor' },
                    { label: 'Eyes', key: 'eyeColor' },
                 ].map((field) => (
                    <div key={field.key} className="space-y-1">
                       <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{field.label}</label>
                       <input 
                          value={profile[field.key as keyof Profile] || ''}
                          onChange={(e) => handleChange(field.key as keyof Profile, e.target.value)}
                          className="w-full bg-zinc-50 border-b border-zinc-200 focus:border-black outline-none px-2 py-2 text-sm font-medium transition-colors"
                       />
                    </div>
                 ))}
              </div>
           </div>
           {/* AI Context */}
           <div className="space-y-4">
               <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
                  <User size={12} /> Career & AI Context
               </h4>
               <div className="space-y-4">
                  <div className="space-y-1">
                      <div className="flex justify-between items-end">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Professional Bio (Short)</label>
                        <div className="flex flex-col items-end space-y-1">
                          <button 
                               type="button"
                               onClick={handleGenerateBio}
                               disabled={isGenerating}
                               className="text-[10px] font-bold uppercase tracking-wider text-purple-600 flex items-center gap-1 hover:bg-purple-50 px-2 py-1 rounded-md transition-colors"
                          >
                              <Sparkles size={12} /> {isGenerating ? 'Writing...' : 'Auto-Write with AI'}
                          </button>
                          <p className="text-[8px] text-zinc-300 font-bold uppercase tracking-widest italic leading-none pb-1">Requires images in library for analysis</p>
                        </div>
                      </div>
                      <textarea
                          value={profile.description || ''}
                          onChange={(e) => handleChange('description', e.target.value)}
                          className="w-full bg-zinc-50 border-b border-zinc-200 focus:border-black outline-none px-4 py-4 text-sm font-medium transition-colors min-h-[160px] leading-relaxed"
                          placeholder="E.g. Aspiring commercial model based in NYC..."
                      />
                  </div>
                  <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Career Goals (For AI Curation)</label>
                      <textarea
                          value={profile.careerGoals || ''}
                          onChange={(e) => handleChange('careerGoals', e.target.value)}
                          className="w-full bg-zinc-50 border-b border-zinc-200 focus:border-black outline-none px-2 py-2 text-sm font-medium transition-colors min-h-[60px]"
                          placeholder="E.g. I want to book more high-fashion runway shows and editorial print work."
                      />
                  </div>
               </div>
            </div>
            

         </div>
      </div>
  );
};
