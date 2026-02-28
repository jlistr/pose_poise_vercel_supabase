import React, { useState } from 'react';
import { Globe, Plus, Trash2, Eye, Edit2, Sparkles, Image as ImageIcon, X, AlertOctagon, CheckCircle, Bell, Share2, ExternalLink } from 'lucide-react';
import { CardData, ImageItem, Profile, Shoot } from '@/types';
import { ImageWithOverlay } from '@/components/ui/ImageWithOverlay';
import { CardIcon } from '@/components/ui/CardIcon';
import { RunwayIcon } from '@/components/ui/RunwayIcon';
import { PortfolioRenderer, PortfolioSettings } from '../portfolio/PortfolioRenderer';
import { NotificationPanel, Notification } from '@/components/ui/NotificationPanel';
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal';
import { ShareModal } from '@/components/ui/ShareModal';


interface LandingProps {
  username: string;
  uid: string;
  profile: Profile;
  library: ImageItem[];
  savedCards: CardData[];
  portfolioId: string | null;
  shoots: Shoot[];
  portfolioSettings: PortfolioSettings;
  notifications: Notification[];
  suggestedDomain?: string | null;
  isDomainAvailable?: boolean;
  domainPrice?: number | null;
  customDomain?: string | null; // New
  isPublic?: boolean; // New
  
  // Handlers
  onNavigate: (mode: 'card' | 'portfolio' | 'profile' | 'edit') => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>, hash?: string) => Promise<boolean>;
  onDeleteAsset: (id: string | number) => void;
  onBatchDeleteAssets?: (ids: string[]) => void;
  onDeleteCard: (id: string) => void;
  onOpenCard: (card: CardData) => void;
  onViewCard: (card: CardData) => void;
  onEditProfile: () => void;
  onOpenPortfolio: () => void;
  onCuratePortfolio: () => void;
  onRemoveNotification: (id: string) => void;
  onAddNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => void;
  onAddShoot: () => void;
  isAssetHashInDB: (hash: string) => Promise<boolean>;
}


const PortfolioPreview: React.FC<{
  shoots: Shoot[];
  settings: PortfolioSettings;
  profile: Profile;
  username: string;
}> = ({ shoots, settings, profile, username }) => {
  const allImages = shoots.flatMap(s => 
    s.images.filter(url => !s.hiddenImages?.includes(url))
  ).slice(0, 10); 

  const identityUrl = `${username}.poseandpoise.studio`;

  return (
    <div className="w-[1240px] h-[900px] bg-white rounded-[4rem] shadow-[0_50px_120px_rgba(0,0,0,0.4)] relative overflow-hidden flex pointer-events-none origin-top border border-white/40 mb-[-620px]" style={{ transform: 'scale(0.32)' }}>
        <div className="w-full h-full overflow-hidden">
            <PortfolioRenderer 
                shoots={shoots}
                settings={settings}
                profile={profile}
                username={username}
                isPublicView={true}
            />
        </div>
    </div>
  );
};

export const Landing: React.FC<LandingProps> = ({ 
  username,
  uid,
  profile,
  library, 
  savedCards, 
  portfolioId,
  onNavigate, 
  onFileUpload, 
  onDeleteAsset, 
  onDeleteCard,
  onOpenCard,
  onViewCard,
  onEditProfile,
  onOpenPortfolio,
  onCuratePortfolio,
  shoots,
  portfolioSettings = { layout: 'grid', showHero: true, groupByCollection: false },
  onBatchDeleteAssets,
  notifications,
  onRemoveNotification,
  onAddNotification,
  onAddShoot,
  suggestedDomain,
  isDomainAvailable,
  domainPrice,
  isAssetHashInDB,
  customDomain,
  isPublic
}) => {
  console.log("LANDING PROPS:", { suggestedDomain, isDomainAvailable, domainPrice, customDomain, isPublic }); // DEBUG LOG
  const [isPruning, setIsPruning] = useState(false);
  const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isNotificationPanelOpen, setIsNotificationPanelOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  
  // Image Preview Logic
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  // Library Logic
  const [isAssetLibraryExpanded, setIsAssetLibraryExpanded] = useState(false);

  // Dismiss Logic
  const [isDomainDismissed, setIsDomainDismissed] = useState(false);
  const [isBellJiggling, setIsBellJiggling] = useState(false);

  const handleDismissDomain = () => {
     setIsDomainDismissed(true);
     onAddNotification({
        title: "Domain Opportunity Saved",
        message: `${suggestedDomain} has been reserved in your notifications.`,
        type: 'offer' 
     });
     
     // Trigger Bell Jiggle
     setIsBellJiggling(true);
     setTimeout(() => setIsBellJiggling(false), 1000);
  };

  const toggleImageForDeletion = (id: string) => {
    if (imagesToDelete.includes(id)) {
      setImagesToDelete(imagesToDelete.filter(i => i !== id));
    } else {
      setImagesToDelete([...imagesToDelete, id]);
    }
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return;

      for (const file of Array.from(e.target.files)) {
          const buffer = await file.arrayBuffer();
          const hashBuffer = await crypto.subtle.digest('SHA-1', buffer);
          const hashArray = Array.from(new Uint8Array(hashBuffer));
          const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

          const isDuplicate = await isAssetHashInDB(hashHex);

          if (isDuplicate) {
              onAddNotification({
                  message: `Image "${file.name}" is a duplicate and was not uploaded.`,
                  type: 'warning',
              });
          } else {
              // This is a bit of a hack, we re-create the event with one file
              const newEvent = { ...e, target: { ...e.target, files: [file] }};
              const success = await onFileUpload(newEvent as any, hashHex);
              if (success) {
                  onAddNotification({
                      message: `Successfully uploaded "${file.name}".`,
                      type: 'success',
                  });
              }
          }
      }
      
      // Clear the input value to allow re-uploading the same file name
      e.target.value = '';
  };


  const handleBatchDelete = async () => {
     if (!onBatchDeleteAssets) return;
     try {
       await onBatchDeleteAssets(imagesToDelete);
       setImagesToDelete([]);
       setIsConfirmingDelete(false);
       setIsPruning(false);
     } catch (err) {
       console.error(err);
     }
  };

  // URL Logic
  const getLiveUrl = () => {
      // 1. Custom Domain
      if (customDomain) {
           if (process.env.NODE_ENV === 'development') {
                return `http://${customDomain}:3000`;
           }
          return `https://${customDomain}`;
      }
      
      // 2. Username Subdomain (Preferred)
      if (username) {
           const subdomain = username.replaceAll(' ', '').trim().toLowerCase();
           return process.env.NODE_ENV === 'development' 
            ? `http://${subdomain}.localhost:3000` 
            : `https://${subdomain}.poseandpoise.studio`;
      }

      // 3. Fallback
      return `/public_preview?portfolioid=${portfolioId || uid}`;
  };

  const liveUrl = getLiveUrl();
  console.log("[DEBUG] Landing liveUrl:", liveUrl, { customDomain, username, env: process.env.NODE_ENV });

  return (
    <div className="max-w-7xl mx-auto space-y-20 py-12 animate-in fade-in duration-1000 relative">
      <ImagePreviewModal 
        isOpen={!!previewImage} 
        imageUrl={previewImage} 
        onClose={() => setPreviewImage(null)} 
      />

      <ShareModal 
        isOpen={isShareModalOpen} 
        onClose={() => setIsShareModalOpen(false)} 
        username={username}
        profileName={profile.name || 'Model'}
      />

      {/* Ambient Background Text */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full overflow-hidden pointer-events-none z-0 flex items-center justify-center">
          <span className="text-[15vw] leading-none font-serif text-zinc-200 whitespace-nowrap select-none blur-sm opacity-30">
            POSE & POISE
          </span>
      </div>

      <header className="text-center space-y-6 relative z-10">
        <div className="flex justify-between items-center px-8 w-full max-w-7xl mx-auto absolute top-0 left-0 right-0">
             <div /> {/* Spacer */}
             <div className="flex gap-4">
                 {isPublic && (
                    <a href={liveUrl} target="_blank" className="px-4 py-2 bg-white/50 backdrop-blur-sm rounded-full border border-white/20 text-[10px] font-bold uppercase tracking-widest hover:bg-white transition-all flex items-center gap-2 shadow-sm">
                        <ExternalLink size={12} /> View Live Site
                    </a>
                 )}
             </div>
        </div>
        <h1 className="text-9xl font-serif tracking-tighter text-black">POSE<span className="text-zinc-200 mx-2">&</span>POISE</h1>
      </header>

       {/* Main Layout Centered */}
       <div className="w-full px-4 md:px-8 relative z-10 space-y-16">
         
         <div className="w-full space-y-12">
           {/* Main Actions / Dashboard */}
           <div className="space-y-2 mb-8 px-2 xl:px-0">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-400">Core Tools</h4>
              <h2 className="text-4xl font-serif">Deployment Studio</h2>
           </div>
          <div className="flex flex-col lg:flex-row gap-12">
        {/* Web Portfolio Card - Redesigned per specifications */}
        <div className={`w-full lg:w-2/3 bg-[#1a1a1a] rounded-[24px] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.25)] flex flex-col transition-all group border border-white/5 ${portfolioId ? 'h-auto lg:h-[720px]' : 'h-auto lg:h-[720px]'}`}>
           {/* Card Top Section */}
           <div className={`p-[50px_40px] text-center text-white ${portfolioId ? 'border-b border-[#333]' : ''}`}>
              <div className="mb-5 flex justify-center">
                 <div className="w-20 h-20 bg-white/10 rounded-3xl flex items-center justify-center transform group-hover:rotate-12 transition-transform duration-500 shadow-2xl">
                    <RunwayIcon size={40} className="text-white" />
                 </div>
              </div>
              <h3 className="text-[36px] my-5 font-semibold tracking-tight leading-none">Web Portfolio</h3>
              <div className="px-0 sm:px-10">
                 <p className="text-[14px] text-[#aaa] mb-8 leading-[1.6]">Professional agency-facing deployment with AI curation.</p>
              </div>
              
            <div className="flex flex-col items-center mt-8 gap-5">
               <div className="flex gap-3 justify-center">
                 <button 
                    onClick={portfolioId ? onOpenPortfolio : onCuratePortfolio}
                    className="px-8 py-4 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-full hover:bg-zinc-100 transition-all flex items-center shadow-lg hover:shadow-xl hover:scale-105"
                 >
                   {!portfolioId ? "Curate Your Portfolio" : "Edit Portfolio"}
                 </button>
               </div>
               <a href="/connect-domain" className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest hover:text-white transition-colors underline decoration-zinc-700 underline-offset-4">
                  Use your own custom domain
               </a>
            </div>

               {/* Domain Search Redirect Placeholder */}
               <a href={`/domain-search?q=${suggestedDomain}`} id="hidden-domain-redirect" className="hidden">Domain Search</a>

               {!portfolioId && (
                  <div className="mt-10 space-y-4 max-w-sm mx-auto text-left bg-white/5 p-6 rounded-2xl border border-white/10">
                     <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2 pl-1">Intelligent AI Curator Expert</p>
                     <div className="space-y-3">
                        <div className="flex items-start gap-3 text-zinc-400">
                           <Sparkles size={14} className="text-purple-400 shrink-0 mt-0.5" />
                           <span className="text-xs leading-relaxed">Auto-arrangement of photos for maximum impact</span>
                        </div>
                        <div className="flex items-start gap-3 text-zinc-400">
                           <CheckCircle size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                           <span className="text-xs leading-relaxed">Best shot selection & Narrative generation</span>
                        </div>
                        <div className="flex items-start gap-3 text-zinc-400">
                           <Edit2 size={14} className="text-blue-400 shrink-0 mt-0.5" />
                           <span className="text-xs leading-relaxed">Aesthetic matching & Layout optimization</span>
                        </div>
                     </div>
                  </div>
               )}

               {!portfolioId && shoots.length === 0 && library.length === 0 && (
                  <p className="text-[10px] text-zinc-500 mt-4 font-bold uppercase tracking-widest">
                     Add images to your library to enable AI Curation
                  </p>
               )}
           </div>

            {/* Card Bottom Section (PREVIEW) */}
            {portfolioId && (
               <div className="bg-[#0d0d0d] flex-1 flex flex-col items-center justify-start pt-12 relative">
                  <div className="text-[#888] text-[11px] uppercase tracking-[1.5px] mb-[25px] text-center font-semibold z-20">Portfolio Identity</div>
                  <PortfolioPreview shoots={shoots} settings={portfolioSettings} profile={profile} username={username} />
                  
                  {/* Glass Gradient Overlay at bottom for depth */}
                  <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0d0d0d] to-transparent z-10" />
               </div>
            )}
         </div>

        {/* Card Studio Action */}
        <div className="w-full lg:w-1/3 bg-white border border-zinc-100 rounded-[2.5rem] hover:shadow-2xl transition-all group relative overflow-hidden flex flex-col lg:h-[720px]">
           <div className="p-10 relative z-10 text-center flex-shrink-0">
              <div className="mb-6 flex justify-center">
                 <div className="w-20 h-20 bg-black/5 rounded-3xl flex items-center justify-center transform group-hover:-rotate-12 transition-transform duration-500 shadow-sm">
                    <CardIcon className="text-black" size={32} />
                 </div>
              </div>
              <h3 className="text-3xl font-serif mb-2">Composite Card</h3>
              <p className="text-sm text-zinc-400 font-light mb-8">Digital card architecture & deployment.</p>
              
               <div className="flex gap-2">
                  <button 
                    onClick={() => onNavigate('card')}
                    className="flex-1 py-4 bg-black text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-zinc-800 transition-colors"
                  >
                    Create New Card
                  </button>
                  <button 
                    onClick={() => setIsShareModalOpen(true)}
                    className="py-4 px-4 bg-zinc-100 text-black rounded-xl hover:bg-zinc-200 transition-colors"
                    title="Share Portfolio"
                  >
                     <Share2 size={16} />
                  </button>
               </div>
           </div>
           

             <div className="bg-zinc-50 p-10 flex-1 flex flex-col border-t border-zinc-100">
                <div className="text-zinc-300 text-[10px] font-bold uppercase tracking-[1.5px] mb-8 text-center text-center">Essential Requirements</div>
                <div className="space-y-6 flex-1 text-center px-4 flex flex-col justify-center">
                   <div className="space-y-4">
                      <p className="text-sm font-serif italic text-zinc-500 leading-relaxed">
                        "Your composite card is your professional handshake. Agencies look for a balanced narrative of your range and physical stats."
                      </p>
                      <div className="h-px w-12 bg-zinc-200 mx-auto" />
                   </div>
                   
                   <div className="grid grid-cols-1 gap-4 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      <div className="space-y-2">
                         <span className="text-black block mb-1">Key Images</span>
                         <p>Headshot • Mid-Shot • Full Body • Profile</p>
                      </div>
                      <div className="space-y-2 pt-4">
                         <span className="text-black block mb-1">Critical Stats</span>
                         <p>Height • Bust • Waist • Hips • Shoes</p>
                      </div>
                   </div>

                   <p className="text-[9px] text-zinc-300 mt-auto pt-8">
                      Standard Size: 5.5" x 8.5" • High Resolution 300 DPI
                   </p>
                </div>
             </div>
        </div>

        {/* Inspirational Timeline Horizontal Strip - REMOVED */}
          </div>
        </div>
      </div>

      <div className="space-y-12 pt-12 border-t border-zinc-50 px-4 md:px-8">

        {/* Header row: title + action buttons */}
        <div className="flex justify-between items-end">
           <div className="space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-400">Archived Content</h4>
              <h2 className="text-4xl font-serif">Asset Library</h2>
           </div>
           <div className="flex items-center gap-3">
              <label className="bg-black text-white px-8 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest cursor-pointer hover:bg-zinc-800 transition-all flex items-center shadow-lg">
                 <Plus size={14} className="mr-2" /> Select Assets
                 <input type="file" multiple className="hidden" onChange={handleFileUpload} />
              </label>
              {onBatchDeleteAssets && (
                  <button
                    onClick={() => { setIsPruning(!isPruning); setImagesToDelete([]); setIsConfirmingDelete(false); }}
                    className={`p-3 rounded-full transition-all flex items-center justify-center ${isPruning ? 'bg-red-100 text-red-600 ring-2 ring-red-200' : 'bg-zinc-100/50 text-zinc-400 hover:bg-zinc-100 hover:text-black'}`}
                    title="Prune Library"
                  >
                    {isPruning ? <X size={20} /> : <Trash2 size={20} />}
                  </button>
              )}
           </div>
        </div>

        {/* Saved Cards Carousel */}
        {savedCards && savedCards.length > 0 && (
            <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex items-center gap-3 mb-6">
                    <CardIcon size={16} className="text-zinc-400" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Composite Cards · {savedCards.length} Saved</span>
                    <div className="h-px flex-1 bg-zinc-100" />
                </div>
                <div className="flex gap-6 overflow-x-auto pb-6 -mx-4 px-4 scrollbar-hide">
                    {savedCards.map(card => (
                        <div key={card.id} className="flex-shrink-0 w-64 group/card relative">
                            <div className="aspect-[3/4] bg-white rounded-3xl border border-zinc-100 overflow-hidden shadow-sm group-hover/card:shadow-xl transition-all duration-500 relative">
                                {card.thumbnailUrl ? (
                                    <img src={card.thumbnailUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover/card:scale-110" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-zinc-50 text-zinc-200">
                                        <CardIcon size={48} />
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 backdrop-blur-[2px]">
                                    <button onClick={() => onViewCard(card)} className="w-32 py-2.5 bg-white text-black rounded-full text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform">View</button>
                                    <button onClick={() => onOpenCard(card)} className="w-32 py-2.5 bg-black text-white rounded-full text-[10px] font-bold uppercase tracking-widest hover:scale-105 transition-transform">Edit</button>
                                    <button onClick={() => card.id && onDeleteCard(card.id)} className="absolute top-4 right-4 p-2 bg-red-500/20 hover:bg-red-500 text-white rounded-full transition-colors backdrop-blur-md"><Trash2 size={14} /></button>
                                </div>
                            </div>
                            <div className="mt-4 px-2">
                                <p className="text-sm font-serif truncate">{card.name || card.profile?.name || 'Untitled Card'}</p>
                                <p className="text-[9px] text-zinc-300 font-bold uppercase tracking-widest mt-1">{new Date(card.timestamp || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Pruning Banner */}
        {isPruning && (
              <div className="p-6 bg-red-50 border border-red-100 rounded-3xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 shadow-sm">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-100 text-red-600 rounded-full"><AlertOctagon size={24} /></div>
                    <div>
                      <p className="font-bold text-red-900 text-lg">Pruning Mode</p>
                      <p className="text-sm text-red-700">Select images to permanently delete.</p>
                    </div>
                 </div>
                 
                 {imagesToDelete.length > 0 && (
                    <div className="flex items-center gap-4">
                       <span className="text-sm font-bold text-red-900">{imagesToDelete.length} selected</span>
                       {isConfirmingDelete ? (
                          <div className="flex items-center gap-2">
                             <button onClick={() => setIsConfirmingDelete(false)} className="px-5 py-2.5 text-sm font-bold rounded-xl hover:bg-red-100 text-red-700">Cancel</button>
                             <button onClick={handleBatchDelete} className="px-5 py-2.5 bg-red-600 text-white text-sm font-bold rounded-xl shadow-lg hover:bg-red-700 hover:scale-105 transition-all">Confirm Delete</button>
                          </div>
                       ) : (
                          <button onClick={() => setIsConfirmingDelete(true)} className="px-5 py-2.5 bg-red-200 text-red-900 text-sm font-bold rounded-xl hover:bg-red-300 transition-colors">Delete Selected</button>
                       )}
                    </div>
                 )}
              </div>
        )}

        {library.length > 0 ? (
          <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
             <div className="flex items-center gap-3 mb-6">
                 <ImageIcon size={16} className="text-zinc-400" />
                 <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Library Assets · {library.length} Uploaded</span>
                 <div className="h-px flex-1 bg-zinc-100" />
             </div>
             <div className="border border-zinc-100 rounded-[2.5rem] p-8 md:p-10 flex flex-col">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                  {(isAssetLibraryExpanded ? library : library.slice(0, 6)).map(img => {
                     const isSelected = isPruning && imagesToDelete.includes(String(img.id));
                     
                     return (
                     <ImageWithOverlay 
                        key={img.id} 
                        image={img} 
                        className={`aspect-[3/4] transition-all duration-300
                          ${isPruning 
                             ? (isSelected ? 'ring-4 ring-red-500 scale-95 opacity-100 z-10 rounded-xl' : 'opacity-60 grayscale hover:opacity-100 hover:scale-[1.02] cursor-pointer') 
                             : ''
                          }
                        `}
                        onClick={isPruning ? () => toggleImageForDeletion(String(img.id)) : () => setPreviewImage(img.url)}
                     >
    
                        {isPruning && isSelected && (
                            <div className="absolute top-4 right-4 bg-red-500 text-white rounded-full p-2 shadow-md z-20">
                               <Trash2 size={16} />
                            </div>
                        )}
                        {isPruning && !isSelected && (
                            <div className="absolute top-4 right-4 bg-black/20 text-white/50 rounded-full p-2 z-20">
                               <div className="w-4 h-4 rounded-full border-2 border-white/50" />
                            </div>
                        )}
                     </ImageWithOverlay>
                  )})}
              </div>
              
              {library.length > 6 && (
                <div className="flex justify-center border-t border-zinc-100 pt-8 mt-8">
                  <button 
                    onClick={() => setIsAssetLibraryExpanded(!isAssetLibraryExpanded)}
                    className="px-6 py-3 bg-zinc-50 border border-zinc-200 text-zinc-600 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-zinc-100 hover:text-black transition-colors"
                  >
                    {isAssetLibraryExpanded ? "Collapse Library" : `View All ${library.length} Assets`}
                  </button>
                </div>
              )}
          </div>
        </div>
        ) : (
          <div className="py-24 text-center bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
             <ImageIcon size={40} className="mx-auto text-zinc-300 mb-4" />
             <p className="text-zinc-400 font-serif text-lg italic">The library awaits your narrative.</p>
          </div>
        )}
      </div>

      {/* Domain Footer Banner Option */}
      {isDomainAvailable && suggestedDomain && !isDomainDismissed && (
         <div className="mt-24 border-t border-zinc-100 pt-16 pb-8">
            <div className="w-full bg-black rounded-[3rem] p-12 relative overflow-hidden group/footer-banner shadow-2xl">
                <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl opacity-50 group-hover/footer-banner:opacity-100 transition-opacity translate-x-1/3 -translate-y-1/3" />
                <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
                   <div className="text-white text-left max-w-xl">
                      <div className="inline-flex items-center gap-3 mb-6">
                          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Available Now</span>
                      </div>
                      <h2 className="text-5xl font-serif text-white mb-4 tracking-tight">Claim <span className="text-zinc-400 italic">{suggestedDomain}</span></h2>
                      <p className="text-zinc-400 text-lg leading-relaxed">Establish a professional footprint beyond social media. Secure your custom domain before someone else claims your name.</p>
                   </div>
                   
                   <div className="flex-shrink-0 flex flex-col items-center gap-4">
                      <a href={`/domain-search?q=${suggestedDomain}`} className="group relative inline-flex items-center justify-center px-12 py-5 font-bold uppercase tracking-[0.2em] text-xs text-black bg-white rounded-full overflow-hidden hover:scale-105 transition-all shadow-xl">
                         <span className="relative z-10 flex items-center gap-3">
                           Review Availability <Globe size={14} />
                         </span>
                         <div className="absolute inset-0 h-full w-full bg-gradient-to-r from-zinc-100 to-zinc-200 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 ease-out" />
                      </a>
                      <button onClick={handleDismissDomain} className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-white transition-colors">
                         Dismiss
                      </button>
                   </div>
                </div>
            </div>
         </div>
      )}

    </div>
  );
};
