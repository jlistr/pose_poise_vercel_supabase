import React from 'react';
import { Profile } from '@/types';
import { ChevronUp, ChevronDown, Check } from 'lucide-react';

interface BackPlateProps {
  layout: 'grid' | 'masonry' | 'triptych' | 'agency' | 'focus' | 'band' | 'quad';
  images: string[];
  profile: Profile;
  isPublic?: boolean;
  email?: string;
  layoutConfig?: Record<number, string>;
  onLayoutConfigChange?: (index: number, type: string) => void;
}

export const BackPlate: React.FC<BackPlateProps> = ({ 
  layout, 
  images, 
  profile, 
  isPublic = false, 
  email = "contact@posepoise.studio",
  layoutConfig = {},
  onLayoutConfigChange
}) => {
  const imagesToUse = images;
  
  // Helper to get style for a slot
  const getSlotStyle = (index: number) => {
    const config = layoutConfig[index];
    if (config === 'tall') return { flex: 1.5 };
    if (config === 'short') return { flex: 0.75 };
    return { flex: 1 };
  };

  const ResizeControls = ({ index }: { index: number }) => {
    if (!onLayoutConfigChange) return null;
    const current = layoutConfig[index];
    
    return (
      <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
         <button 
           onClick={(e) => { e.stopPropagation(); onLayoutConfigChange(index, 'tall'); }}
           className={`p-1 rounded bg-white/90 shadow-sm hover:bg-white text-zinc-800 ${current === 'tall' ? 'text-blue-600 ring-1 ring-blue-500' : ''}`}
           title="Make Taller"
         >
           <ChevronUp size={12} />
         </button>
         <button 
           onClick={(e) => { e.stopPropagation(); onLayoutConfigChange(index, 'normal'); }}
           className={`p-1 rounded bg-white/90 shadow-sm hover:bg-white text-zinc-800 ${!current || current === 'normal' ? 'text-blue-600 ring-1 ring-blue-500' : ''}`}
           title="Reset Size"
         >
           <Check size={12} />
         </button>
         <button 
           onClick={(e) => { e.stopPropagation(); onLayoutConfigChange(index, 'short'); }}
           className={`p-1 rounded bg-white/90 shadow-sm hover:bg-white text-zinc-800 ${current === 'short' ? 'text-blue-600 ring-1 ring-blue-500' : ''}`}
           title="Make Shorter"
         >
           <ChevronDown size={12} />
         </button>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col p-10 bg-white" style={{ backgroundColor: '#ffffff' }}>
      <h3 className="text-[10px] font-serif uppercase tracking-widest mb-6 border-b pb-4 text-center px-8" style={{ color: '#000000', borderColor: '#f4f4f5' }}>
        {isPublic 
            ? (profile?.name ? `${profile.name.toLowerCase().replace(/\s+/g, '')}.posepoise.studio` : 'posepoise.studio')
            : (email || 'contact@posepoise.studio')
        }
      </h3>
      <div className="flex-1 overflow-hidden mb-8">
        {layout === 'grid' && (
          <div className="flex gap-3 h-full min-h-0">
             {/* Left Column */}
            <div className="flex-1 flex flex-col gap-3">
               {[1, 3].map(idx => (
                 imagesToUse[idx] ? (
                 <div 
                   key={idx} 
                   className="relative w-full overflow-hidden rounded-sm border bg-zinc-50 group transition-all duration-300 ease-in-out" 
                   style={{ backgroundColor: '#fafafa', borderColor: '#f4f4f5', ...getSlotStyle(idx) }}
                 >
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[idx] ? `url(${imagesToUse[idx]})` : 'none' }} />
                    <ResizeControls index={idx} />
                 </div>
                 ) : null
               ))}
            </div>
             {/* Right Column */}
            <div className="flex-1 flex flex-col gap-3">
               {[2, 4].map(idx => (
                 imagesToUse[idx] ? (
                 <div 
                   key={idx} 
                   className="relative w-full overflow-hidden rounded-sm border bg-zinc-50 group transition-all duration-300 ease-in-out" 
                   style={{ backgroundColor: '#fafafa', borderColor: '#f4f4f5', ...getSlotStyle(idx) }}
                 >
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[idx] ? `url(${imagesToUse[idx]})` : 'none' }} />
                     <ResizeControls index={idx} />
                 </div>
                 ) : null
               ))}
            </div>
          </div>
        )}
        {layout === 'masonry' && (
          <div className="flex gap-3 h-full min-h-0">
             <div className="flex-1 flex flex-col gap-3 min-h-0">
                <div className="flex-[3] relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[1] ? `url(${imagesToUse[1]})` : 'none' }} />
                </div>
                <div className="flex-[2] relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[2] ? `url(${imagesToUse[2]})` : 'none' }} />
                </div>
             </div>
             <div className="flex-1 flex flex-col gap-3 min-h-0 pt-6">
                <div className="flex-[2] relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                     <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[3] ? `url(${imagesToUse[3]})` : 'none' }} />
                </div>
                <div className="flex-[3] relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                     <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[4] ? `url(${imagesToUse[4]})` : 'none' }} />
                </div>
             </div>
          </div>
        )}
        {layout === 'triptych' && (
          <div className="flex gap-3 h-full">
             <div className="w-1/3 flex flex-col gap-2">
                <div className="flex-1 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[1] ? `url(${imagesToUse[1]})` : 'none' }} />
                </div>
                <div className="flex-1 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[2] ? `url(${imagesToUse[2]})` : 'none' }} />
                </div>
                <div className="flex-1 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[3] ? `url(${imagesToUse[3]})` : 'none' }} />
                </div>
             </div>
             <div className="flex-1 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: (imagesToUse[4] || imagesToUse[0]) ? `url(${imagesToUse[4] || imagesToUse[0]})` : 'none' }} />
             </div>
          </div>
        )}
        {layout === 'agency' && (
            <div className="flex gap-3 h-full">
                <div className="w-1/2 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                    <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[1] ? `url(${imagesToUse[1]})` : 'none' }} />
                </div>
                <div className="w-1/2 grid grid-cols-2 gap-2">
                   {[2, 3, 4, 5].map(idx => (
                       <div key={idx} className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                            <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[idx] ? `url(${imagesToUse[idx]})` : 'none' }} />
                       </div>
                   ))}
                </div>
            </div>
        )}
        {layout === 'focus' && (
            <div className="grid grid-rows-2 gap-3 h-full">
                <div className="grid grid-cols-3 gap-3 h-full">
                    <div className="col-span-2 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                         <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[1] ? `url(${imagesToUse[1]})` : 'none' }} />
                    </div>
                    <div className="col-span-1 relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                         <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[2] ? `url(${imagesToUse[2]})` : 'none' }} />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-3 h-full">
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                         <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[3] ? `url(${imagesToUse[3]})` : 'none' }} />
                    </div>
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                         <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[4] ? `url(${imagesToUse[4]})` : 'none' }} />
                    </div>
                </div>
            </div>
        )}
        {layout === 'quad' && (
             <div className="grid grid-cols-2 grid-rows-2 gap-3 h-full">
                  {[1, 2, 3, 4].map(idx => (
                      <div key={idx} className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                          <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[idx] ? `url(${imagesToUse[idx]})` : 'none' }} />
                      </div>
                  ))}
             </div>
        )}
        {layout === 'band' && (
             <div className="flex flex-col h-full">
                 <div className="flex-1 grid grid-cols-2 gap-2 mb-2">
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                          <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[1] ? `url(${imagesToUse[1]})` : 'none' }} />
                    </div>
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                          <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[2] ? `url(${imagesToUse[2]})` : 'none' }} />
                    </div>
                 </div>
                 <div className="py-2 bg-black text-white text-center font-serif text-xl uppercase tracking-widest my-2" style={{ backgroundColor: '#000000', color: '#ffffff' }}>
                     {profile?.name}
                 </div>
                 <div className="flex-1 grid grid-cols-2 gap-2 mt-2">
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                          <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[3] ? `url(${imagesToUse[3]})` : 'none' }} />
                    </div>
                    <div className="relative overflow-hidden rounded-sm bg-zinc-50" style={{ backgroundColor: '#fafafa' }}>
                          <div className="absolute inset-0 w-full h-full bg-cover bg-center" style={{ backgroundImage: imagesToUse[4] ? `url(${imagesToUse[4]})` : 'none' }} />
                    </div>
                 </div>
             </div>
        )}
      </div>
      <div className="space-y-6 pt-6 border-t border-zinc-100" style={{ borderColor: '#f4f4f5' }}>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-[9px] font-bold uppercase tracking-[0.25em] text-zinc-400" style={{ color: '#a1a1aa' }}>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Height</span><span className="text-black" style={{ color: '#000000' }}>{profile?.height}</span></div>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Bust</span><span className="text-black" style={{ color: '#000000' }}>{profile?.bust}</span></div>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Waist</span><span className="text-black" style={{ color: '#000000' }}>{profile?.waist}</span></div>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Hips</span><span className="text-black" style={{ color: '#000000' }}>{profile?.hips}</span></div>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Shoe</span><span className="text-black" style={{ color: '#000000' }}>{profile?.shoeSize}</span></div>
           <div className="flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Hair</span><span className="text-black" style={{ color: '#000000' }}>{profile?.hairColor}</span></div>
           <div className="col-span-2 flex justify-between border-b pb-1" style={{ borderColor: '#f4f4f5' }}><span>Eyes</span><span className="text-black" style={{ color: '#000000' }}>{profile?.eyeColor}</span></div>
        </div>
      </div>
    </div>
  );
};
