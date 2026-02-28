import React, { useState } from 'react';
import { Plus, X, Edit2, Sparkles, Tag, Eye, EyeOff, Check, Image as ImageIcon, Maximize2, Camera, Trash2 } from 'lucide-react';
import { Shoot, ImageItem } from '@/types';
import { MetadataUploadModal } from '@/components/ui/MetadataUploadModal';
import { ModernDatePicker } from '@/components/ui/ModernDatePicker';

interface PortfolioBuilderProps {
  shoots: Shoot[];
  onAddShoot: () => void;
  onShootUpload: (shootId: string | number, e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpdateShootName: (shootId: string | number, name: string) => void;
  // onUpdateShootMeta replaced by batch update
  onUpdateShootMeta: (shootId: string | number, field: keyof Shoot, value: string | string[]) => void; 
  onRemoveImage: (shootId: string | number, imageIndex: number) => void;
  onToggleVisibility?: (shootId: string | number, url: string) => void;
  library: ImageItem[];
  onAddImagesToShoot: (shootId: string | number, imageUrls: string[]) => void;
  onNext: () => void;
  onBack: () => void;
  highlightedImageUrls?: string[];
  onToggleHighlight?: (url: string) => void;
  onOpenAI?: () => void;
  mode?: 'create' | 'edit'; 
  viewMode?: 'portfolio' | 'card'; // New Prop to distinguish use case
  onMoveImage?: (sourceShootId: string | number, destShootId: string | number, imageUrl: string) => void;
  onDeleteShoot?: (shootId: string | number) => void;
}

const PhotographerCreditReminder: React.FC<{ onDismiss: () => void }> = ({ onDismiss }) => {
  const [isVisible, setIsVisible] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onDismiss, 600); // wait for exit animation
    }, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div className={`absolute -top-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-white border border-indigo-100 px-6 py-2 rounded-full shadow-xl shadow-indigo-500/10 z-20 transition-all duration-700
      ${isVisible ? 'translate-y-0 opacity-100 scale-100' : '-translate-y-4 opacity-0 scale-95'}
    `}>
       <div className="bg-indigo-500 p-1.5 rounded-full text-white">
          <Camera size={12} />
       </div>
       <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 whitespace-nowrap">
          Psst! Friendly reminder to credit your photographer 📸
       </span>
       <button onClick={() => setIsVisible(false)} className="text-zinc-300 hover:text-indigo-500 transition-colors">
          <X size={12} />
       </button>
    </div>
  );
};

export const PortfolioBuilder: React.FC<PortfolioBuilderProps> = ({ 
  shoots, 
  onAddShoot, 
  onShootUpload, 
  onUpdateShootName,
  onUpdateShootMeta,
  onRemoveImage,
  onToggleVisibility,
  library,
  onAddImagesToShoot,
  onNext, 
  onBack,
  highlightedImageUrls = [],
  onToggleHighlight,
  onOpenAI,
  mode = 'create',
  viewMode = 'portfolio',
  onMoveImage // New Prop
}) => {
  const [editingShootId, setEditingShootId] = useState<string | number | null>(null);
  const [selectedLibraryImages, setSelectedLibraryImages] = useState<string[]>([]);
  const [dismissedReminders, setDismissedReminders] = useState<Set<string | number>>(new Set());
  const [dragOverShootId, setDragOverShootId] = useState<string | number | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false); // collapsed by default

  const handleDragStart = (e: React.DragEvent, sourceShootId: string | number, imageUrl: string) => {
    e.dataTransfer.setData('sourceShootId', String(sourceShootId));
    e.dataTransfer.setData('imageUrl', imageUrl);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, shootId: string | number) => {
    e.preventDefault(); // Necessary to allow dropping
    setDragOverShootId(shootId);
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragLeave = (e: React.DragEvent) => {
    setDragOverShootId(null);
  };

  const handleDrop = (e: React.DragEvent, destShootId: string | number) => {
    e.preventDefault();
    setDragOverShootId(null);

    // Check for internal drags first (library-to-shoot or shoot-to-shoot)
    const sourceShootId = e.dataTransfer.getData('sourceShootId');
    const imageUrl = e.dataTransfer.getData('imageUrl');

    if (sourceShootId && imageUrl) {
      // Internal drag: library or another shoot
      if (sourceShootId === 'library') {
        onAddImagesToShoot(destShootId, [imageUrl]);
      } else if (String(sourceShootId) !== String(destShootId)) {
        onMoveImage?.(sourceShootId, destShootId, imageUrl);
      }
      return;
    }

    // No internal drag data → must be an OS file drop from Finder/Explorer
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const imageFiles = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
      if (imageFiles.length > 0) {
        // Synthesize a ChangeEvent to pipe through the existing onShootUpload handler
        const dt = new DataTransfer();
        imageFiles.forEach(f => dt.items.add(f));
        const syntheticInput = document.createElement('input');
        syntheticInput.type = 'file';
        syntheticInput.multiple = true;
        Object.defineProperty(syntheticInput, 'files', { value: dt.files, writable: false });
        const syntheticEvent = { target: syntheticInput } as unknown as React.ChangeEvent<HTMLInputElement>;
        onShootUpload(destShootId, syntheticEvent);
      }
    }
  };

  const getShootToEdit = () => shoots.find(s => s.id === editingShootId);

  const toggleLibrarySelection = (url: string) => {
    setSelectedLibraryImages(prev => 
      prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]
    );
  };

  const handleAddToShoot = (shootId: string | number) => {
    onAddImagesToShoot(shootId, selectedLibraryImages);
    setSelectedLibraryImages([]);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 animate-in slide-in-from-bottom-4">
      <div className="text-center mb-12 relative">
        <div className="inline-flex items-center space-x-2 bg-zinc-100 px-3 py-1 rounded-full mb-4">
           <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
           <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
             {viewMode === 'card' ? 'Step 2: Selection' : 'Step 1: Content'}
           </span>
        </div>
        <h2 className="text-4xl font-serif mb-2">{viewMode === 'card' ? 'Asset Selection' : 'Curation Studio'}</h2>
        <p className="text-zinc-400 uppercase tracking-widest text-xs">
            {viewMode === 'card' 
              ? 'Select images for your composite card' 
              : (mode === 'edit' ? 'Manage your collections & assets' : 'Organize your shoots & credits')}
        </p>
        
         {onOpenAI && viewMode !== 'card' && (
            <div className="absolute top-0 right-0 flex flex-col items-end space-y-2">
               <div className="bg-white border border-indigo-100 p-3 rounded-xl shadow-lg shadow-indigo-500/5 max-w-[200px] animate-in fade-in slide-in-from-right-4">
                  <p className="text-[9px] text-zinc-500 leading-relaxed">
                     <span className="font-bold text-indigo-500 block mb-1">Feeling unorganized?</span>
                     One click to auto-group shoots, find dates & select your best work.
                  </p>
               </div>
               <button 
                 onClick={onOpenAI}
                 className="flex items-center space-x-2 text-[10px] font-bold uppercase px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full hover:shadow-lg hover:scale-105 transition-all shadow-md shadow-indigo-500/20"
               >
                 <Sparkles size={14} /> <span>AI Curator Expert</span>
               </button>
            </div>
         )}
      </div>

      {/* Quick Add Library — Collapsible */}
      <div className="mb-12">
         <button
           onClick={() => setIsLibraryOpen(o => !o)}
           className="flex items-center gap-3 w-full mb-4 px-2 group"
         >
            <ImageIcon size={14} className="text-zinc-400" />
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400 group-hover:text-black transition-colors">Quick Add from Library</h3>
            <span className="ml-1 bg-zinc-100 text-zinc-500 text-[10px] font-bold px-2 py-0.5 rounded-full">{library.length}</span>
            <div className="h-px flex-1 bg-zinc-100" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300 group-hover:text-zinc-500 transition-colors">{isLibraryOpen ? 'Collapse' : 'Expand'}</span>
            <svg className={`w-4 h-4 text-zinc-300 transition-transform duration-300 ${isLibraryOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
         </button>

         {isLibraryOpen && (
           <div className="animate-in fade-in slide-in-from-top-2 duration-200">
             {selectedLibraryImages.length > 0 && (
               <div className="flex items-center justify-between mb-3 px-2">
                 <span className="text-xs text-black font-bold bg-zinc-100 px-3 py-1 rounded-full animate-in fade-in">
                   {selectedLibraryImages.length} Selected
                 </span>
               </div>
             )}
             <div className="bg-zinc-50/50 border border-zinc-100 rounded-3xl p-6 overflow-x-auto">
                 <div className="flex space-x-4 min-w-max">
                    {library.map((img) => {
                      const isSelected = selectedLibraryImages.includes(img.url);
                      return (
                        <div 
                          key={img.id} 
                          onClick={() => toggleLibrarySelection(img.url)}
                          draggable
                          onDragStart={(e) => {
                              e.dataTransfer.setData('sourceShootId', 'library');
                              e.dataTransfer.setData('imageUrl', img.url);
                              e.dataTransfer.effectAllowed = 'copy';
                          }}
                          className={`relative w-32 aspect-[3/4] rounded-xl overflow-hidden cursor-pointer transition-all duration-200 group
                             ${isSelected ? 'ring-4 ring-black scale-95 shadow-lg' : 'hover:scale-105 hover:shadow-md'}
                          `}
                        >
                           <img src={img.url} className="w-full h-full object-cover" />
                           {isSelected && (
                              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                 <div className="bg-black text-white p-1 rounded-full shadow-sm"><Check size={16} /></div>
                              </div>
                           )}
                        </div>
                      );
                    })}
                    {library.length === 0 && (
                       <div className="w-full py-8 text-center text-zinc-400 italic text-sm">
                          No images in library. Upload some below!
                       </div>
                    )}
                 </div>
             </div>
             {selectedLibraryImages.length > 0 && shoots.length > 0 && (
               <div className="flex justify-center mt-4 relative z-10">
                   <button 
                      onClick={() => handleAddToShoot(shoots[0].id)}
                      className="bg-black text-white px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg hover:scale-105 transition-transform flex items-center gap-2"
                   >
                      <Plus size={14} /> Add to "{shoots[0].name || 'Selection'}"
                   </button>
               </div>
             )}
           </div>
         )}
      </div>

      {viewMode === 'card' ? (
         /* --- SINGLE CANVAS FOR COMP CARD --- */
         <div className="bg-white border border-zinc-200 rounded-[2rem] shadow-sm p-8 min-h-[400px]">
             {shoots.length > 0 && (
                 <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {/* Render images from the first (and only) shoot container */}
                        {shoots[0].images.map((img, i) => {
                             const s = shoots[0];
                             const isHidden = s.hiddenImages?.includes(img);
                             return (
                               <div 
                                 key={i} 
                                 className={`relative group/img aspect-[3/4] rounded-xl overflow-hidden transition-opacity cursor-grab active:cursor-grabbing ${isHidden ? 'opacity-40' : 'opacity-100'}`}
                                 draggable
                                 onDragStart={(e) => handleDragStart(e, s.id, img)}
                               >
                                  <img src={img} className="w-full h-full object-cover shadow-sm pointer-events-none" />
                                  <div className="absolute top-2 right-2 flex space-x-2 transition-all opacity-0 group-hover/img:opacity-100 items-center">
                                      <button 
                                        onClick={() => onRemoveImage(s.id, i)}
                                        className="p-1.5 bg-white/90 rounded-full text-zinc-400 hover:text-white hover:bg-red-500 transition-all"
                                      >
                                        <X size={14} />
                                      </button>
                                  </div>
                               </div>
                             );
                        })}
                        {/* Upload Button */}
                        <label className="aspect-[3/4] border-2 border-dashed border-zinc-100 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-zinc-300 hover:bg-zinc-50 transition-all w-full">
                            <Plus className="text-zinc-300 mb-2" />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">Upload New</span>
                            <input 
                              type="file" 
                              multiple 
                              className="hidden" 
                              onChange={(e) => onShootUpload(shoots[0].id, e)} 
                            />
                        </label>
                    </div>
                    {/* Simplified Drop Area Feedback */}
                    <div 
                        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${dragOverShootId === shoots[0].id ? 'border-indigo-500 bg-indigo-50' : 'border-zinc-100 text-zinc-300'}`}
                        onDragOver={(e) => handleDragOver(e, shoots[0].id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, shoots[0].id)}
                    >
                         <p className="text-xs uppercase tracking-widest font-bold">
                            {shoots[0].images.length === 0 ? "Drag library images here or upload to start" : "Drag to add more images"}
                         </p>
                    </div>
                 </div>
             )}
         </div>
      ) : (
        /* --- STANDARD PORTFOLIO MODE (Multiple Shoots) --- */
        <div className="space-y-12">
        {shoots.map(s => (
          <div 
            key={s.id} 
            className={`bg-white border rounded-[2rem] shadow-sm group relative transition-colors duration-300 p-8 ${dragOverShootId === s.id ? 'border-indigo-500 bg-indigo-50/10 ring-2 ring-indigo-500/20' : 'border-zinc-100'}`}
            onDragOver={(e) => handleDragOver(e, s.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, s.id)}
          >
            {/* Metadata Row */}
            <div className="flex flex-wrap gap-4 mb-6 text-xs text-zinc-400 items-center">
                {/* Vibes Tags */}
                {s.vibes && s.vibes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                    {s.vibes.map(v => (
                        <div key={v} className="flex items-center gap-1 bg-zinc-50 px-3 py-1 rounded-full">
                            <Sparkles size={10} /> <span className="uppercase tracking-wider font-bold">{v}</span>
                        </div>
                    ))}
                    </div>
                )}

                {/* Photographer Credit Logic */}
                {s.photographer ? (
                     <div className="flex items-center gap-1 text-black bg-zinc-50 px-3 py-1 rounded-full border border-zinc-100">
                        <Camera size={10} />
                        <span className="uppercase tracking-wider font-bold text-[10px]">{s.photographer}</span>
                     </div>
                ) : (
                    s.images.length > 0 && (
                        <button 
                            onClick={() => setEditingShootId(s.id)}
                            className="flex items-center gap-2 text-zinc-300 hover:text-zinc-500 transition-colors group/credit"
                            title="Add Photographer Credit"
                        >
                            <Camera size={12} className="group-hover/credit:text-purple-400 transition-colors" />
                            <span className="text-[9px] uppercase font-bold tracking-widest border-b border-dotted border-zinc-200 group-hover/credit:border-purple-300 group-hover/credit:text-purple-400 transition-colors">
                                No Credit Listed
                            </span>
                        </button>
                    )
                )}

                {/* Studio */}
                {s.studio && (
                    <div className="flex items-center gap-1 bg-zinc-50 px-3 py-1 rounded-full">
                        <span>📍 {s.studio}</span>
                    </div>
                )}
            </div>

            {/* Images Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {s.images.map((img, i) => {
                const isHidden = s.hiddenImages?.includes(img);
                return (
                  <div 
                    key={i} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, s.id, img)}
                    className={`relative group/img aspect-[3/4] rounded-xl overflow-hidden transition-opacity cursor-grab active:cursor-grabbing ${isHidden ? 'opacity-40' : 'opacity-100'}`}
                  >
                     <img src={img} className="w-full h-full object-cover shadow-sm pointer-events-none" /> {/* disabling pointer events on img prevents ghost image issues sometimes */}
                     
                     <div className="absolute top-2 right-2 flex space-x-2 transition-all opacity-0 group-hover/img:opacity-100 items-center">
                        {onToggleHighlight && (
                           <button 
                             onClick={() => onToggleHighlight(img)}
                             className={`p-1.5 rounded-full transition-all ${highlightedImageUrls.includes(img) ? 'bg-indigo-500 text-white' : 'bg-white/90 text-zinc-400 hover:text-indigo-500'}`}
                             title="Highlight / Maximize Size"
                           >
                             <Maximize2 size={12} />
                           </button>
                        )}
                        <button 
                          onClick={() => onToggleVisibility?.(s.id, img)}
                          className={`p-1.5 bg-white/90 rounded-full ${isHidden ? 'text-zinc-400' : 'text-zinc-600'} hover:text-black transition-all`}
                          title={isHidden ? "Show in Live View" : "Hide from Live View"}
                        >
                          {isHidden ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button 
                          onClick={() => onRemoveImage(s.id, i)}
                          className="p-1.5 bg-white/90 rounded-full text-zinc-400 hover:text-white hover:bg-red-500 transition-all"
                        >
                          <X size={14} />
                        </button>
                     </div>
                  </div>
                );
              })}
              <label className="aspect-[3/4] border-2 border-dashed border-zinc-100 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-zinc-300 hover:bg-zinc-50 transition-all w-full">
                <Plus className="text-zinc-300 mb-2" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">Add Image</span>
                <input 
                  type="file" 
                  multiple 
                  className="hidden" 
                  onChange={(e) => onShootUpload(s.id, e)} 
                />
              </label>
            </div>
          </div>
        ))}
        
        <button 
          onClick={onAddShoot} 
          className="w-full py-8 border-2 border-dashed border-zinc-100 rounded-3xl text-zinc-300 font-bold uppercase tracking-widest hover:border-zinc-800 hover:text-zinc-800 transition-all"
        >
          + Add Photoshoot Set
        </button>
      </div>
     )}
      
      <div className="mt-12 flex justify-between pt-8 border-t border-zinc-50">
        <button onClick={onBack} className="text-zinc-400 hover:text-black font-bold uppercase text-[10px] tracking-widest">
            {mode === 'edit' ? 'Cancel' : 'Back'}
        </button>
        <button onClick={onNext} className="px-10 py-4 bg-black text-white rounded-full font-bold uppercase text-xs tracking-widest shadow-xl hover:scale-105 transition-transform flex items-center gap-2">
           <span>{mode === 'edit' ? 'Save & Return to Editor' : 'Proceed to Editor'}</span>
        </button>
      </div>

      {editingShootId && getShootToEdit() && (
        <MetadataUploadModal
           files={[]} // No new files
           imageUrls={getShootToEdit()!.images}
           initialData={{
              name: getShootToEdit()!.name,
              vibes: getShootToEdit()!.vibes,
              photographer: getShootToEdit()!.photographer,
              photographerUrl: getShootToEdit()!.photographerUrl,
              studio: getShootToEdit()!.studio,
              studioUrl: getShootToEdit()!.studioUrl,
               date: getShootToEdit()!.date,
            }}
            onConfirm={(meta: any) => {
               const sId = editingShootId;
               // Batch update parent
               if (meta.name !== undefined) onUpdateShootName(sId, meta.name);
               if (meta.vibes !== undefined) onUpdateShootMeta(sId, 'vibes', meta.vibes);
               if (meta.photographer !== undefined) onUpdateShootMeta(sId, 'photographer', meta.photographer);
               if (meta.photographerUrl !== undefined) onUpdateShootMeta(sId, 'photographerUrl', meta.photographerUrl);
               if (meta.studio !== undefined) onUpdateShootMeta(sId, 'studio', meta.studio);
               if (meta.studioUrl !== undefined) onUpdateShootMeta(sId, 'studioUrl', meta.studioUrl);
               if (meta.date !== undefined) onUpdateShootMeta(sId, 'date', meta.date);
               setEditingShootId(null);
            }}
           onCancel={() => setEditingShootId(null)}
        />
      )}
    </div>
  );
};
