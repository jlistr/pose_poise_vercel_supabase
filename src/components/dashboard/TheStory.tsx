import React, { useState } from 'react';
import { Plus, Feather, Sun, Briefcase, Star, Zap, Camera, Sparkles, Edit2 } from 'lucide-react';
import { Shoot } from '@/types';

interface TheStoryProps {
  shoots: Shoot[];
  onAdd: () => void;
  layout?: 'horizontal' | 'vertical';
  onEdit?: (shoot: Shoot) => void;
  isEditable?: boolean;
}

export const TheStory: React.FC<TheStoryProps> = ({ shoots, onAdd, layout = 'horizontal', onEdit, isEditable = false }) => {
  const [expandedShootId, setExpandedShootId] = useState<string | number | null>(null);

  const sortedShoots = [...shoots]
    // .filter(s => s.date) // Allow undated shoots
    .sort((a, b) => {
        if (!a.date) return -1;
        if (!b.date) return 1;
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  if (sortedShoots.length === 0) return null;

  const getVibeIcon = (vibes?: string[]) => {
      const vibe = vibes?.[0]?.toLowerCase() || 'default';
      const iconSize = layout === 'vertical' ? 24 : 16;
      
      // Two-tone logic: We use the Lucide icon but style it with fill and stroke
      // For true SVG two-tone we might need custom SVGs, but we can approximate with fill-opacity
      const commonProps = { size: iconSize, strokeWidth: 1.5 };
      
      if (vibe.includes('editorial')) return { 
          icon: <Feather {...commonProps} className="text-purple-600 fill-purple-200" />, 
          bg: 'bg-purple-50', border: 'border-purple-200', color: 'text-purple-600'
      };
      if (vibe.includes('commercial')) return { 
          icon: <Briefcase {...commonProps} className="text-blue-600 fill-blue-200" />, 
          bg: 'bg-blue-50', border: 'border-blue-200', color: 'text-blue-600'
      };
      if (vibe.includes('lifestyle')) return { 
          icon: <Sun {...commonProps} className="text-orange-600 fill-orange-200" />, 
          bg: 'bg-orange-50', border: 'border-orange-200', color: 'text-orange-600'
      };
      if (vibe.includes('fashion')) return { 
          icon: <Sparkles {...commonProps} className="text-pink-600 fill-pink-200" />, 
          bg: 'bg-pink-50', border: 'border-pink-200', color: 'text-pink-600'
      };
      if (vibe.includes('beauty')) return { 
          icon: <Star {...commonProps} className="text-rose-600 fill-rose-200" />, 
          bg: 'bg-rose-50', border: 'border-rose-200', color: 'text-rose-600'
      };
      if (vibe.includes('studio')) return { 
          icon: <Zap {...commonProps} className="text-yellow-600 fill-yellow-200" />, 
          bg: 'bg-yellow-50', border: 'border-yellow-200', color: 'text-yellow-600'
      };
      if (vibe.includes('street')) return { 
          icon: <Camera {...commonProps} className="text-emerald-600 fill-emerald-200" />, 
          bg: 'bg-emerald-50', border: 'border-emerald-200', color: 'text-emerald-600'
      };
      
      return { 
          icon: <Sparkles {...commonProps} className="text-zinc-500 fill-zinc-200" />, 
          bg: 'bg-zinc-100', border: 'border-zinc-200', color: 'text-zinc-500'
      };
  };

  // --- VERTICAL LAYOUT (The Story Overlay) ---
  if (layout === 'vertical') {
      return (
          <div className="w-full max-w-3xl mx-auto py-24 px-6 md:px-0">
              <div className="relative border-l-2 border-zinc-100 ml-6 md:ml-0 space-y-16">
                  {sortedShoots.map((shoot, i) => {
                       const { icon, bg, border } = getVibeIcon(shoot.vibes);
                       const hasImage = shoot.images.length > 0;
                       
                       return (
                           <div key={shoot.id} className="relative pl-12 group animate-in slide-in-from-bottom-8 duration-700 fill-mode-backwards" style={{ animationDelay: `${i * 100}ms` }}>
                               {/* Timeline Node */}
                               <div className={`
                                   absolute left-[-21px] top-0 w-11 h-11 rounded-full border-[4px] border-white shadow-sm flex items-center justify-center z-10
                                   ${bg} ${border} transition-transform group-hover:scale-110
                               `}>
                                   {icon}
                               </div>

                               {/* Content */}
                               <div className="bg-white rounded-3xl p-8 border border-zinc-100 shadow-sm hover:shadow-xl transition-all duration-500 group-hover:-translate-y-1">
                                   <div className="flex justify-between items-start mb-6">
                                       <div>
                                           <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 block mb-2">
                                               {shoot.date ? new Date(shoot.date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Undated'}
                                           </span>
                                           <h3 className="text-2xl font-serif font-bold text-black flex items-center gap-3">
                                               {shoot.name}
                                               {isEditable && onEdit && (
                                                   <button 
                                                       onClick={(e) => { e.stopPropagation(); onEdit(shoot); }}
                                                       className="p-2 rounded-full bg-zinc-50 text-zinc-400 hover:text-black hover:bg-zinc-100 transition-colors"
                                                   >
                                                       <Edit2 size={14} />
                                                   </button>
                                               )}
                                           </h3>
                                            {(shoot.photographer || shoot.studio || shoot.location) && (
                                                <p className="text-xs text-zinc-500 mt-1">
                                                    {shoot.photographer && `By ${shoot.photographer}`} 
                                                    {shoot.photographer && shoot.studio && ' • '}
                                                    {shoot.studio}
                                                    {(shoot.photographer || shoot.studio) && shoot.location && ' • '}
                                                    {shoot.location}
                                                </p>
                                            )}
                                           
                                           {/* Vibes Tags */}
                                           {shoot.vibes && shoot.vibes.length > 0 && (
                                               <div className="flex flex-wrap gap-2 mt-3">
                                                   {shoot.vibes.map(v => (
                                                       <span key={v} className="px-2 py-1 bg-zinc-50 rounded-md text-[9px] font-bold uppercase tracking-widest text-zinc-500 border border-zinc-100">
                                                           {v}
                                                       </span>
                                                   ))}
                                               </div>
                                           )}
                                       </div>
                                   </div>

                                   {/* Images Grid */}
                                   {hasImage ? (
                                       <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                           {shoot.images.map((img, idx) => (
                                               <div key={idx} className={`rounded-xl overflow-hidden bg-zinc-50 border border-zinc-100 shadow-sm aspect-[3/4] ${idx === 0 ? 'md:col-span-2 md:row-span-2' : ''}`}>
                                                   <img src={img} className="w-full h-full object-cover transition-transform duration-700 hover:scale-105" />
                                               </div>
                                           ))}
                                       </div>
                                   ) : (
                                       <div className="p-12 text-center bg-zinc-50/50 rounded-2xl border border-dashed border-zinc-200">
                                            <Camera size={24} className="mx-auto text-zinc-300 mb-2" />
                                            <p className="text-xs text-zinc-400 italic">No images in this chapter yet.</p>
                                            {isEditable && onEdit && (
                                                <button onClick={() => onEdit(shoot)} className="mt-4 text-[10px] font-bold uppercase tracking-widest text-black underline">
                                                    Add Images
                                                </button>
                                            )}
                                       </div>
                                   )}
                               </div>
                           </div>
                       );
                  })}
                  
                  {isEditable && (
                    <div className="relative pl-12 pb-24">
                        <button 
                            onClick={onAdd}
                            className="w-full py-6 border-2 border-dashed border-zinc-200 rounded-2xl text-zinc-400 hover:text-black hover:border-black hover:bg-zinc-50 transition-all flex items-center justify-center gap-3 font-serif italic text-lg group"
                        >
                            <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center group-hover:bg-black group-hover:text-white transition-colors">
                                <Plus size={16} />
                            </div>
                            Add New Chapter
                        </button>
                    </div>
                  )}
              </div>
          </div>
      );
  }

  // --- HORIZONTAL LAYOUT (Original Dashboard) ---
  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 py-16 border-t border-zinc-100/50">
       <div className="flex items-baseline justify-between px-4 mb-4">
          <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 flex items-center gap-2">
             <Sparkles size={12} /> The Story
          </h4>
          <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-300">{sortedShoots.length} Chapters</span>
       </div>
       
       <div className="relative w-full overflow-x-auto pb-32 pt-32 hide-scrollbar min-h-[400px] flex items-center">
          {/* Central Axis Line */}
          <div className="absolute top-1/2 left-0 right-0 h-px bg-zinc-200" />
          
          {/* Interactive container */}
          <div className="flex px-12 min-w-max relative z-10 items-center h-full">
             
             {/* Start Node */}
             <div className="w-3 h-3 rounded-full bg-black ring-4 ring-white shadow-sm mr-16 relative flex-shrink-0 z-20" />

             {sortedShoots.map((shoot, i) => {
                const { icon, color, bg, border } = getVibeIcon(shoot.vibes);
                const hasImage = shoot.images.length > 0;
                const isAbove = i % 2 === 0;
                const isExpanded = expandedShootId === shoot.id;

                return (
                <div 
                   key={shoot.id} 
                   className={`
                      relative group flex-shrink-0 mx-8 transition-all duration-700 ease-spring
                      ${isExpanded ? 'w-[400px] z-50' : 'w-16 hover:mx-12 z-20'}
                   `}
                   style={{ 
                      marginTop: isAbove ? '-160px' : '160px',
                      marginBottom: isAbove ? '0' : '0' 
                   }}
                >
                   {/* Vertical Connector Line */}
                   <div 
                      className={`absolute left-1/2 w-px bg-zinc-200 -z-10 transition-all duration-500 origin-center`}
                      style={{
                         top: isAbove ? '50%' : 'auto',
                         bottom: isAbove ? 'auto' : '50%',
                         height: '80px', // Distance to center axis
                         transform: isExpanded ? 'scaleY(1.2)' : 'scaleY(1)'
                      }}
                   />

                   {/* Main Node Content */}
                   <div 
                      onClick={() => setExpandedShootId(isExpanded ? null : shoot.id)}
                      className={`
                         cursor-pointer transition-all duration-500 ease-out
                         ${isExpanded ? 'transform scale-100' : 'hover:scale-110 active:scale-95'}
                      `}
                   >
                       {isExpanded ? (
                           // EXPANDED CARD
                           <div className="bg-white p-4 rounded-2xl border border-zinc-100 shadow-xl ring-1 ring-black/5 animate-in zoom-in-95 duration-300">
                               <div className="flex items-center gap-3 mb-3">
                                   <div className={`w-8 h-8 rounded-full flex items-center justify-center ${bg} ${color}`}>
                                       {icon}
                                   </div>
                                   <div className="overflow-hidden">
                                      <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5">
                                         {shoot.date ? new Date(shoot.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Recent'}
                                      </p>
                                      <h5 className="text-sm font-serif font-bold truncate">{shoot.name}</h5>
                                   </div>
                               </div>
                               {hasImage ? (
                                  <div className="grid grid-cols-2 gap-2">
                                     {shoot.images.slice(0, 4).map((img, idx) => (
                                        <div key={idx} className="aspect-square rounded-lg overflow-hidden bg-zinc-100">
                                           <img src={img} className="w-full h-full object-cover" />
                                        </div>
                                     ))}
                                  </div>
                               ) : (
                                  <div className="p-8 text-center bg-zinc-50 rounded-lg border border-dashed border-zinc-200">
                                      <p className="text-[10px] text-zinc-400 italic">No images yet</p>
                                  </div>
                               )}
                           </div>
                       ) : (
                           // COLLAPSED CIRCULAR NODE
                           <div className="relative group/node">
                               {hasImage ? (
                                   <div className={`
                                       w-16 h-16 rounded-full border-[3px] shadow-lg overflow-hidden relative z-10 transition-all duration-500 bg-white
                                       ${border} ${isAbove ? 'animate-float-slow' : 'animate-float-delayed'}
                                       group-hover/node:ring-4 group-hover/node:ring-black/5
                                   `}>
                                       <img src={shoot.images[0]} className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity grayscale group-hover:grayscale-0" />
                                   </div>
                               ) : (
                                   <div className={`
                                       w-16 h-16 rounded-full border-[3px] shadow-sm flex items-center justify-center relative z-10 bg-white transition-all
                                       ${bg} ${border} ${color} ${isAbove ? 'animate-float-slow' : 'animate-float-delayed'}
                                   `}>
                                       {icon}
                                   </div>
                               )}
                               
                               {/* Hover Date Label */}
                               <div className={`
                                   absolute left-1/2 -translate-x-1/2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-all duration-300 px-3 py-1 bg-black text-white text-[9px] font-bold rounded-full pointer-events-none z-20
                                   ${isAbove ? '-top-8 translate-y-2 group-hover:translate-y-0' : '-bottom-8 -translate-y-2 group-hover:translate-y-0'}
                               `}>
                                   {shoot.date ? new Date(shoot.date).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }) : 'Unknown'}
                               </div>
                           </div>
                       )}
                   </div>
                </div>
             )})}

             {/* Add Button on Axis */}
             {onAdd && (
                 <div className="ml-16 relative group z-20">
                    <button 
                      onClick={onAdd}
                      className="w-12 h-12 rounded-full bg-white border-2 border-dashed border-zinc-300 flex items-center justify-center text-zinc-300 hover:text-black hover:border-black transition-all hover:scale-110 shadow-sm"
                    >
                       <Plus size={20} />
                    </button>
                 </div>
             )}
          </div>
       </div>
    </div>
  );
};
