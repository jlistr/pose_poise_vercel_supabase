import React, { useState, useEffect } from 'react';
import { X, Feather, Briefcase, Sun, Sparkles, Star, Zap, Camera, MapPin, Tag } from 'lucide-react';
import { Shoot, ImageItem } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface ShootModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (shoot: Shoot) => void;
  initialShoot?: Shoot | null;
  library?: ImageItem[];
}

const VIBE_OPTIONS = [
  { id: 'editorial', label: 'Editorial', icon: Feather, color: 'text-purple-500', bg: 'bg-purple-100', border: 'border-purple-200' },
  { id: 'commercial', label: 'Commercial', icon: Briefcase, color: 'text-blue-500', bg: 'bg-blue-100', border: 'border-blue-200' },
  { id: 'lifestyle', label: 'Lifestyle', icon: Sun, color: 'text-orange-500', bg: 'bg-orange-100', border: 'border-orange-200' },
  { id: 'fashion', label: 'Fashion', icon: Sparkles, color: 'text-pink-500', bg: 'bg-pink-100', border: 'border-pink-200' },
  { id: 'beauty', label: 'Beauty', icon: Star, color: 'text-rose-500', bg: 'bg-rose-100', border: 'border-rose-200' },
  { id: 'studio', label: 'Studio', icon: Zap, color: 'text-yellow-500', bg: 'bg-yellow-100', border: 'border-yellow-200' },
  { id: 'street', label: 'Street', icon: Camera, color: 'text-zinc-500', bg: 'bg-zinc-100', border: 'border-zinc-200' },
];

export const ShootModal: React.FC<ShootModalProps> = ({ isOpen, onClose, onSave, initialShoot, library = [] }) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [selectedVibe, setSelectedVibe] = useState(VIBE_OPTIONS[0].id);
  const [customTags, setCustomTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  
  // Image State
  const [images, setImages] = useState<string[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  useEffect(() => {
    if (initialShoot) {
        setName(initialShoot.name);
        setDate(initialShoot.date || '');
        setLocation(initialShoot.location || '');
        const primary = initialShoot.vibes.find(v => VIBE_OPTIONS.some(o => o.id === v)) || VIBE_OPTIONS[0].id;
        setSelectedVibe(primary);
        setCustomTags(initialShoot.vibes.filter(v => v !== primary));
        setImages(initialShoot.images || []);
    } else {
        setName('');
        setDate('');
        setLocation('');
        setSelectedVibe(VIBE_OPTIONS[0].id);
        setCustomTags([]);
        setImages([]);
    }
    setIsPickerOpen(false);
  }, [initialShoot, isOpen]);

  if (!isOpen) return null;

  const handleAddTag = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && newTag.trim()) {
          e.preventDefault();
          if (!customTags.includes(newTag.trim())) {
              setCustomTags([...customTags, newTag.trim()]);
          }
          setNewTag('');
      }
  };

  const removeTag = (tag: string) => {
      setCustomTags(customTags.filter(t => t !== tag));
  };
  
  const toggleImage = (url: string) => {
      setImages(prev => 
         prev.includes(url) ? prev.filter(u => u !== url) : [...prev, url]
      );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name ) return;

    const newShoot: Shoot = {
      id: initialShoot?.id || uuidv4(),
      name,
      date,
      location,
      vibes: [selectedVibe, ...customTags],
      images: images
    };

    onSave(newShoot);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl scale-100 animate-in zoom-in-95 duration-300 max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between sticky top-0 bg-white z-10 shrink-0">
          <h2 className="text-xl font-serif font-bold">{initialShoot ? 'Edit Chapter' : 'Add to Your Story'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={20} className="text-zinc-400" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
            
            <div className="space-y-4">
                <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">Event Name</label>
                    <input 
                    type="text"
                    placeholder="e.g. Vogue Summer Campaign"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5 font-serif text-lg"
                    autoFocus
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">Date</label>
                        <input 
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5 font-mono text-sm"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1 flex items-center gap-1">
                            <MapPin size={12} /> Location
                        </label>
                        <input 
                        type="text"
                        placeholder="e.g. Paris, France"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5 text-sm"
                        />
                    </div>
                </div>
            </div>
            
            {/* Image Management */}
            <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1">
                        <Camera size={12} /> Highlights ({images.length})
                    </label>
                    <button 
                       type="button" 
                       onClick={() => setIsPickerOpen(!isPickerOpen)}
                       className="text-[10px] font-bold uppercase text-indigo-500 hover:text-indigo-600"
                    >
                        {isPickerOpen ? 'Done Selecting' : '+ Add Photos'}
                    </button>
                </div>
                
                {isPickerOpen ? (
                    <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200 animate-in slide-in-from-top-2">
                        <div className="grid grid-cols-4 gap-2 max-h-[200px] overflow-y-auto p-1">
                            {library.map((img) => (
                                <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => toggleImage(img.url)}
                                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${images.includes(img.url) ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                >
                                    <img src={img.url} className="w-full h-full object-cover" alt="" />
                                    {images.includes(img.url) && (
                                        <div className="absolute inset-0 bg-indigo-500/20 flex items-center justify-center">
                                            <div className="w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center">
                                                <X size={10} className="text-white" />
                                            </div>
                                        </div>
                                    )}
                                </button>
                            ))}
                            {library.length === 0 && <p className="col-span-4 text-center text-xs text-zinc-400 py-4">Upload photos to library first</p>}
                        </div>
                    </div>
                ) : (
                    <div className="flex gap-2 overflow-x-auto pb-2 min-h-[80px]">
                        {images.length === 0 ? (
                            <div className="w-full h-20 border-2 border-dashed border-zinc-200 rounded-xl flex items-center justify-center text-zinc-400 text-xs">
                                No highlights yet
                            </div>
                        ) : (
                           images.map((url, i) => (
                               <div key={i} className="relative w-20 h-20 flex-shrink-0 rounded-xl overflow-hidden border border-zinc-100 group">
                                   <img src={url} className="w-full h-full object-cover" />
                                   <button 
                                      type="button"
                                      onClick={() => toggleImage(url)}
                                      className="absolute top-1 right-1 w-5 h-5 bg-black/50 text-white rounded-full items-center justify-center hidden group-hover:flex hover:bg-red-500 transition-colors"
                                   >
                                       <X size={12} />
                                   </button>
                               </div>
                           ))
                        )}
                        <button 
                           type="button" 
                           onClick={() => setIsPickerOpen(true)}
                           className="w-20 h-20 flex-shrink-0 rounded-xl border-2 border-zinc-200 hover:border-zinc-300 border-dashed flex flex-col items-center justify-center text-zinc-400 hover:text-zinc-600 transition-colors bg-zinc-50"
                        >
                            <Camera size={20} className="mb-1" />
                            <span className="text-[9px] font-bold uppercase">Add</span>
                        </button>
                    </div>
                )}
            </div>

            <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1">Primary Vibe</label>
                <div className="grid grid-cols-4 gap-3">
                    {VIBE_OPTIONS.map((option) => {
                    const isSelected = selectedVibe === option.id;
                    const Icon = option.icon;
                    return (
                        <button
                            key={option.id}
                            type="button"
                            onClick={() => setSelectedVibe(option.id)}
                            className={`
                            flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200
                            ${isSelected 
                                ? `${option.bg} ${option.border} ring-2 ring-offset-2 ring-black/5 shadow-sm scale-105` 
                                : 'bg-white border-zinc-100 hover:bg-zinc-50 hover:border-zinc-200 text-zinc-400 grayscale hover:grayscale-0'
                            }
                            `}
                        >
                            <div className={`mb-2 ${isSelected ? option.color : 'text-current'}`}>
                                <Icon size={20} />
                            </div>
                            <span className={`text-[9px] font-bold uppercase tracking-wider ${isSelected ? 'text-black' : 'text-zinc-400'}`}>
                                {option.label}
                            </span>
                        </button>
                    );
                    })}
                </div>
            </div>
            
            {/* Custom Tags */}
            <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 ml-1 flex items-center gap-1">
                    <Tag size={12} /> Additional Tags
                </label>
                <div className="flex flex-wrap gap-2 p-4 bg-zinc-50 rounded-xl border border-zinc-200 min-h-[80px] content-start">
                    {customTags.map(tag => (
                        <span key={tag} className="px-3 py-1 bg-white rounded-full text-xs font-bold text-zinc-600 shadow-sm border border-zinc-100 flex items-center gap-2">
                            {tag}
                            <button onClick={() => removeTag(tag)} className="text-zinc-400 hover:text-red-500"><X size={12} /></button>
                        </span>
                    ))}
                    <input 
                        type="text"
                        placeholder="Type & Enter..."
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={handleAddTag}
                        className="bg-transparent text-sm focus:outline-none min-w-[100px] flex-1"
                    />
                </div>
            </div>

            <div className="pt-4 mt-auto">
                <button 
                type="submit"
                disabled={!name}
                className="w-full py-4 bg-black text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                {initialShoot ? 'Save Changes' : 'Create Entry'}
                </button>
            </div>

            </form>
        </div>
      </div>
    </div>
  );
};
