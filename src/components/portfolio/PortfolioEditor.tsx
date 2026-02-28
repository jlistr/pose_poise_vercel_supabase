import React, { useState, useEffect } from 'react';
import { Shoot, Profile, ImageItem } from '@/types';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { LayoutGrid, AppWindow, Maximize2, Globe, Lock, ExternalLink, Layers, RefreshCw, Grid2x2, Sparkles, Type, Play, ChevronDown, Clock, Check, Eye, Image as ImageIcon } from 'lucide-react';
import { PortfolioRenderer, PortfolioSettings } from './PortfolioRenderer';
import { ShootModal } from '@/components/ui/ShootModal';

// Extended settings for local UI state
interface EditorSettings extends PortfolioSettings {
    _isAppearanceMenuOpen?: boolean;
    _isAIMenuOpen?: boolean;
}

interface PortfolioEditorProps {
  shoots: Shoot[];
  initialSettings?: PortfolioSettings;
  isPublic: boolean;
  username: string;
  profile: Profile;
  portfolioId: string | null;
  customDomain?: string; // New Prop
  onUpdate: (settings: PortfolioSettings) => void;
  onPublish: (isPublic: boolean) => Promise<void>;
  onCurate: () => void;
  onBack: () => void;
  onRemoveDuplicates?: (indices: number[]) => Promise<void>;
  onApplySuggestions?: (heroIndex: number, highlightIndices: number[]) => Promise<void>;
  onOpenAI: () => void;
  onOpenDomains: () => void;
  onSaveShoot?: (shoot: Shoot) => void;
  library?: ImageItem[]; // Optional if not used directly
}

const DEFAULT_SETTINGS: PortfolioSettings = {
  layout: 'grid',
  showHero: true,
  groupByCollection: false,
  heroStyle: 'standard',
  heroTextOverlay: false,
  heroAnimation: 'none',
  showBio: false,
  bioStyle: 'standard'
};

export const PortfolioEditor: React.FC<PortfolioEditorProps> = ({ 
  shoots, 
  initialSettings, 
  isPublic: initialIsPublic = false, 
  username,
  profile,
  portfolioId,
  customDomain,
  onUpdate, 
  onPublish, 
  onCurate,
  onBack,
  onRemoveDuplicates,
  onApplySuggestions,
  onOpenAI,
  onOpenDomains,
  onSaveShoot,
  library
}) => {

  const [settings, setSettings] = useState<EditorSettings>(() => ({
    ...(initialSettings || DEFAULT_SETTINGS),
    _isAppearanceMenuOpen: false,
    _isAIMenuOpen: false
  }));
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  
  // Sync state with prop if parent updates it (e.g. after fetch)
  useEffect(() => {
    setIsPublic(initialIsPublic);
  }, [initialIsPublic]);

  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  // Image Library State
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // Shoot Editing State
  const [editingShoot, setEditingShoot] = useState<Shoot | null>(null);
  const [isShootModalOpen, setIsShootModalOpen] = useState(false);

  const [lastSavedSettings, setLastSavedSettings] = useState<string>(JSON.stringify(initialSettings || DEFAULT_SETTINGS));

  const handleEditShoot = (shoot: Shoot) => {
    setEditingShoot(shoot);
    setIsShootModalOpen(true);
  };

  const handleSaveShoot = (shoot: Shoot) => {
      onSaveShoot?.(shoot);
      setEditingShoot(null);
      setIsShootModalOpen(false);
  };

  // Debounced Auto-save
  useEffect(() => {
    const currentSettingsStr = JSON.stringify(settings);
    if (currentSettingsStr === lastSavedSettings) {
      setHasChanges(false);
      return;
    }

    setHasChanges(true);
    const timer = setTimeout(async () => {
      setIsSaving(true);
      try {
        // Strip UI state before saving
        const { _isAppearanceMenuOpen, ...persistentSettings } = settings;
        await onUpdate(persistentSettings);
        setLastSavedSettings(currentSettingsStr);
        setHasChanges(false);
      } catch (error) {
        console.error("Auto-save failed:", error);
      } finally {
        setIsSaving(false);
      }
    }, 2000); // 2 second debounce

    return () => clearTimeout(timer);
  }, [settings, onUpdate]);

  const handlePublishToggle = async () => {
    const newState = !isPublic;
    setIsPublic(newState);
    await onPublish(newState);
  };
  
  // Logic: 
  // 1. Custom Domain if active
  // 2. Subdomain via username
  // 3. Fallback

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
      return `/public_preview?portfolioid=${portfolioId || 'uid'}`;
  };

  const targetUrl = isPublic ? getLiveUrl() : `/public_preview?portfolioid=${portfolioId}`;

  return (
    <div className="max-w-[1600px] mx-auto py-8 px-8 min-h-screen flex flex-col">

      {/* Editor Toolbar */}
      <div className="sticky top-4 z-40 bg-zinc-900/90 backdrop-blur-md text-white p-2 pl-6 pr-2 rounded-full shadow-2xl mb-12 flex justify-between items-center animate-in slide-in-from-top-4 border border-white/5">
         <div className="flex items-center space-x-6">
            <BrandIcon size={20} className="text-white" />
            <div className="h-4 w-px bg-white/20"></div>

            {/* Manage Content Button (New) */}
            <button 
                onClick={onCurate}
                className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-full transition-all border border-transparent text-zinc-400 hover:text-white hover:bg-white/10"
            >
                <ImageIcon size={14} />
                <span>Content & Shoots</span>
            </button>

            
            {/* Appearance Menu */}
            <div className="relative">
                <button 
                  onClick={() => setSettings(s => ({ ...s, _isAppearanceMenuOpen: !s._isAppearanceMenuOpen, _isAIMenuOpen: false }))}
                  className={`flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-full transition-all border ${
                      settings._isAppearanceMenuOpen 
                      ? 'bg-white/10 border-white/20 text-white' 
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                   <Eye size={14} />
                   <span>Appearance</span>
                   <ChevronDown size={12} className={`transition-transform ${settings._isAppearanceMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {settings._isAppearanceMenuOpen && (
                    <div className="absolute top-full left-0 mt-4 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-2 min-w-[240px] flex flex-col gap-1 overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                         {/* Layout Toggle */}
                         <button 
                            onClick={() => setSettings(s => ({ 
                                ...s, 
                                layout: settings.layout === 'grid' ? 'masonry' : settings.layout === 'masonry' ? 'bento' : 'grid' 
                            }))}
                            className="flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors group"
                        >
                           <span className="flex items-center gap-3">
                                {settings.layout === 'grid' ? <LayoutGrid size={14} /> : settings.layout === 'masonry' ? <Maximize2 size={14} /> : <Grid2x2 size={14} />}
                                <span>
                                  Layout: <span className="text-white ml-1">
                                    {settings.layout === 'grid' ? 'Classic Grid' : settings.layout === 'masonry' ? 'Masonry' : 'Bento'}
                                  </span>
                                </span>
                           </span>
                           <span className="text-[9px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-500 group-hover:bg-zinc-700 group-hover:text-zinc-300 transition-colors">TAP TO CHANGE</span>
                        </button>

                         {/* Group Toggle */}
                         <button 
                            onClick={() => setSettings(s => ({ ...s, groupByCollection: !s.groupByCollection }))}
                            className={`flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                settings.groupByCollection ? 'bg-indigo-500/10 text-indigo-300' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                            }`}
                        >
                           <span className="flex items-center gap-3"><Layers size={14} /> Group by Shoot</span>
                           {settings.groupByCollection && <Check size={12} />}
                        </button>

                        <div className="h-px bg-white/5 my-1" />

                        <button 
                            onClick={() => setSettings(s => ({ ...s, showBio: !s.showBio }))}
                            className={`flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                settings.showBio ? 'bg-indigo-500/10 text-indigo-300' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                            }`}
                        >
                           <span className="flex items-center gap-3"><Type size={14} /> Bio Section</span>
                           {settings.showBio && <Check size={12} />}
                        </button>
                        
                        {/* Bio Sub-settings */}
                        {settings.showBio && (
                            <div className="pl-9 space-y-1 mt-1 mb-2">
                                 <button 
                                    onClick={() => setSettings(s => ({ ...s, bioStyle: 'standard' }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.bioStyle === 'standard' ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Standard</span>
                                   {settings.bioStyle === 'standard' && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, bioStyle: 'sticky' }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.bioStyle === 'sticky' ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Sticky Sidebar</span>
                                   {settings.bioStyle === 'sticky' && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, bioStyle: 'split' }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.bioStyle === 'split' ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Split (Hero)</span>
                                   {settings.bioStyle === 'split' && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                            </div>
                        )}

                        {/* Hero Toggle */}
                        <button 
                            onClick={() => setSettings(s => ({ ...s, showHero: !s.showHero }))}
                            className={`flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                settings.showHero ? 'bg-indigo-500/10 text-indigo-300' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                            }`}
                        >
                           <span className="flex items-center gap-3"><AppWindow size={14} /> Hero Section</span>
                           {settings.showHero && <Check size={12} />}
                        </button>

                        {/* Hero Sub-settings */}
                        {settings.showHero && (
                            <div className="pl-9 space-y-1 mt-1">
                                 <button 
                                    onClick={() => setSettings(s => ({ ...s, heroStyle: settings.heroStyle === 'full' ? 'standard' : 'full' }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.heroStyle === 'full' ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Full Screen</span>
                                   {settings.heroStyle === 'full' && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, heroAnimation: settings.heroAnimation === 'zoom' ? 'none' : 'zoom' }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.heroAnimation === 'zoom' ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Animation</span>
                                   {settings.heroAnimation === 'zoom' && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                                
                                <button 
                                    onClick={() => setSettings(s => ({ ...s, heroTextOverlay: !s.heroTextOverlay }))}
                                    className={`flex items-center justify-between w-full px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors ${
                                        settings.heroTextOverlay ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-300'
                                    }`}
                                >
                                   <span>Text Overlay</span>
                                   {settings.heroTextOverlay && <div className="w-1 h-1 rounded-full bg-indigo-400" />}
                                </button>
                            </div>
                        )}
                    </div>
                )}
                
                {settings._isAppearanceMenuOpen && (
                    <div className="fixed inset-0 z-[-1]" onClick={() => setSettings(s => ({ ...s, _isAppearanceMenuOpen: false }))} />
                )}
            </div>

            <div className="h-4 w-px bg-white/20"></div>

            {/* Custom Domain Button */}
            <button 
               onClick={onOpenDomains}
               className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-full border border-transparent text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
               <Globe size={14} />
               <span>Get Domain</span>
            </button>
         </div>

         {/* Right Actions */}
         <div className="flex items-center space-x-2">
             
             {/* AI Assistant Menu */}
             <div className="relative">
                <button 
                   onClick={() => setSettings(s => ({ ...s, _isAIMenuOpen: !s._isAIMenuOpen, _isAppearanceMenuOpen: false }))}
                   className={`flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-full transition-all border ${
                       settings._isAIMenuOpen
                       ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.2)]' 
                       : 'border-transparent text-indigo-300/80 hover:text-indigo-300 hover:bg-indigo-500/10'
                   }`}
                >
                   <Sparkles size={14} />
                   <span>AI Assistant</span>
                </button>

                {settings._isAIMenuOpen && (
                    <div className="absolute top-full right-0 mt-4 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-2 min-w-[240px] flex flex-col gap-1 overflow-hidden animate-in fade-in slide-in-from-top-2 z-50">
                        <button 
                           onClick={() => { onOpenAI(); setSettings(s => ({ ...s, _isAIMenuOpen: false })); }}
                           className="flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors group"
                        >
                           <span className="flex items-center gap-3">
                               <Sparkles size={14} className="text-indigo-400 group-hover:text-white transition-colors" />
                               <span>Enhance Aesthetics</span>
                           </span>
                        </button>

                        <button 
                           onClick={() => { onCurate(); setSettings(s => ({ ...s, _isAIMenuOpen: false })); }}
                           className="flex items-center justify-between w-full px-3 py-3 text-[10px] font-bold uppercase tracking-wider rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
                        >
                           <span className="flex items-center gap-3">
                               <Layers size={14} />
                               <span>Auto-Curate Portfolio</span>
                           </span>
                        </button>
                    </div>
                )}
                 {settings._isAIMenuOpen && (
                    <div className="fixed inset-0 z-[-1]" onClick={() => setSettings(s => ({ ...s, _isAIMenuOpen: false }))} />
                )}
             </div>

             {/* Preview / View Live Link */}
             {targetUrl && (
                <a 
                  href={targetUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-5 py-2.5 rounded-full transition-all bg-white/10 text-white hover:bg-white hover:text-black border border-white/20 hover:border-white"
                >
                   <Eye size={14} />
                   <span>{isPublic ? 'View Live' : 'Preview'}</span>
                   <ExternalLink size={12} />
                </a>
             )}

             <div className="h-4 w-px bg-white/20 mx-2"></div>

             {/* Save Status - Compact */}
             <div className={`p-2 rounded-full ${isSaving ? 'animate-pulse text-zinc-500' : hasChanges ? 'text-indigo-400' : 'text-green-500/50'}`}>
                {isSaving ? <RefreshCw size={14} className="animate-spin" /> : hasChanges ? <div className="w-2 h-2 rounded-full bg-indigo-500" /> : <div className="w-2 h-2 rounded-full bg-green-500/50" />}
             </div>

             {/* Publish Action */}
             <button 
               onClick={handlePublishToggle}
               className={`flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest px-6 py-3 rounded-full transition-all active:scale-95 ${
                 isPublic 
                 ? 'bg-zinc-800 text-zinc-400 hover:bg-red-500/10 hover:text-red-400 border border-transparent hover:border-red-500/20' 
                 : 'bg-white text-black hover:bg-zinc-200 border border-transparent shadow-[0_0_20px_rgba(255,255,255,0.1)]'
               }`}
             >
                {isPublic ? (
                    <>
                        <Lock size={14} />
                        <span>Make Private</span>
                    </>
                ) : (
                    <>
                        <Globe size={14} />
                        <span>Go Live!</span>
                    </>
                )}
             </button>
         </div>
      </div>

      <div className="flex-1">
         <PortfolioRenderer 
            shoots={shoots} 
            settings={settings} 
            profile={profile} 
            onEditShoot={handleEditShoot} // Pass edit handler
            onUpdateSettings={(updates) => setSettings(s => ({ ...s, ...updates }))}
         />
      </div>
      
      <div className="mt-12 text-center text-xs text-zinc-400 uppercase tracking-widest font-bold">
         <p>Portfolio Editor Mode</p>
         <button onClick={onBack} className="mt-4 hover:text-black underline">Back to Dashboard</button>
      </div>

       <ShootModal 
          isOpen={isShootModalOpen} 
          onClose={() => { setIsShootModalOpen(false); setEditingShoot(null); }} 
          onSave={handleSaveShoot} 
          initialShoot={editingShoot}
          library={library}
       />

    </div>
  );
};
