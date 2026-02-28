
import React, { useState } from 'react';
import { Shoot } from '@/types';
import { Calendar, User, Tag, MapPin, Camera, X } from 'lucide-react';

interface TimelineViewProps {
  shoots: Shoot[];
  onImageClick?: (url: string) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({ shoots, onImageClick }) => {
  // Sort shoots by date (descending)
  const sortedShoots = [...shoots].sort((a, b) => {
    return new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
  });

  const [expandedShootId, setExpandedShootId] = useState<string | number | null>(null);

  // Helper to format date
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Unknown Date';
    return new Date(dateStr).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getVibeIcon = (vibe: string) => {
      const v = vibe.toLowerCase();
      // SVG Paths for two-tone style icons
      if (v.includes('editorial') || v.includes('fashion')) return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
             <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" className="opacity-40" />
             <path d="M12 22v-5" />
          </svg>
      );
      if (v.includes('commercial') || v.includes('brand')) return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
             <rect x="3" y="3" width="7" height="7" strokeOpacity="1" />
             <rect x="14" y="3" width="7" height="7" strokeOpacity="0.4" />
             <rect x="14" y="14" width="7" height="7" strokeOpacity="1" />
             <rect x="3" y="14" width="7" height="7" strokeOpacity="0.4" />
          </svg>
      );
      if (v.includes('runway') || v.includes('walk')) return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
             <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeOpacity="1" fill="currentColor" fillOpacity="0.1" />
          </svg>
      );
      if (v.includes('beauty') || v.includes('portrait')) return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
             <circle cx="12" cy="12" r="10" strokeOpacity="0.4" />
             <path d="M8 14s1.5 2 4 2 4-2 4-2" />
             <line x1="9" y1="9" x2="9.01" y2="9" strokeWidth="2" />
             <line x1="15" y1="9" x2="15.01" y2="9" strokeWidth="2" />
          </svg>
      );
      if (v.includes('digital') || v.includes('polaroid')) return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
             <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeOpacity="1" />
             <circle cx="8.5" cy="8.5" r="1.5" strokeOpacity="0.4" />
             <polyline points="21 15 16 10 5 21" strokeOpacity="0.4" />
          </svg>
      );
      // Default
      return <Tag size={18} strokeOpacity={0.6} />;
  };

  return (
    <div className="relative max-w-4xl mx-auto py-12 px-4">
      {/* Central Line */}
      <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-zinc-300 to-transparent md:-translate-x-1/2" />

      <div className="space-y-24">
        {sortedShoots.map((shoot, index) => {
          const isEven = index % 2 === 0;
          const isExpanded = expandedShootId === shoot.id;
          const hasImages = shoot.images.length > 0;

          return (
            <div key={shoot.id} className={`relative flex flex-col md:flex-row gap-8 items-center ${isEven ? 'md:flex-row-reverse' : ''}`}>
              
              {/* Timeline Node */}
              <div className="absolute left-8 md:left-1/2 w-4 h-4 bg-black border-4 border-white rounded-full shadow-lg md:-translate-x-1/2 z-10 shrink-0 transform -translate-x-1/2 md:translate-x-[-50%]" />

              {/* Date & Info Side */}
              <div className="w-full md:w-1/2 pl-16 md:pl-0 md:px-12 text-left md:text-right flex flex-col items-start md:items-end">
                  <div className={`flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2 ${isEven ? 'md:flex-row-reverse' : ''}`}>
                      <Calendar size={12} />
                      <span>{formatDate(shoot.date)}</span>
                  </div>
                  <h3 className="text-2xl font-serif mb-4">{shoot.name}</h3>
                  
                  {/* Credits */}
                  <div className={`space-y-1 text-sm text-zinc-600 flex flex-col items-start md:items-end`}>
                    {shoot.photographer && (
                        <div className="flex items-center gap-2">
                            <Camera size={14} className="text-zinc-400" />
                            <span>{shoot.photographer}</span>
                        </div>
                    )}
                    {shoot.studio && (
                        <div className="flex items-center gap-2">
                             <MapPin size={14} className="text-zinc-400" />
                            <span>{shoot.studio}</span>
                        </div>
                    )}
                  </div>

                  {/* Vibe Icons */}
                  {shoot.vibes.length > 0 && (
                      <div className={`flex flex-wrap gap-4 mt-6 justify-start md:justify-end`}>
                          {shoot.vibes.map(tag => (
                              <div key={tag} className="flex flex-col items-center md:items-end gap-1 group/vibe">
                                  <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 transition-transform group-hover/vibe:scale-110 shadow-sm border border-indigo-100 relative overflow-hidden">
                                      {/* Two-tone effect background */}
                                      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-100 to-transparent opacity-50" />
                                      {getVibeIcon(tag)}
                                  </div>
                                  <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 group-hover/vibe:text-indigo-500 transition-colors">{tag}</span>
                              </div>
                          ))}
                      </div>
                  )}
                  
                  {/* Edit/Add Images Action */}
                   <button 
                      onClick={() => console.log("Edit shoot:", shoot.id) /* TODO: Wire to onUpdate */}
                      className="mt-6 text-[10px] font-bold uppercase tracking-widest text-zinc-300 hover:text-black flex items-center gap-1 transition-colors border-b border-transparent hover:border-black pb-0.5"
                   >
                       <Camera size={12} /> Add / Manage Images
                   </button>
              </div>

              {/* Collection Stack / Burst View */}
              <div className="w-full md:w-1/2 pl-16 md:pl-0 md:px-12">
                 {hasImages ? (
                     <div 
                        className={`relative transition-all duration-500 ease-spring ${isExpanded ? 'h-auto min-h-[400px]' : 'h-64 cursor-pointer group'}`}
                        onClick={() => !isExpanded && setExpandedShootId(shoot.id)}
                     >
                        {isExpanded ? (
                            // Burst Grid View
                            <div className="relative animate-in zoom-in-95 duration-500">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setExpandedShootId(null); }}
                                    className="absolute -top-4 -right-4 z-50 bg-black text-white p-2 rounded-full hover:scale-110 transition-transform shadow-xl"
                                >
                                    <X size={16} />
                                </button>
                                <div className="grid grid-cols-2 gap-4">
                                    {shoot.images.map((img, i) => (
                                        <div 
                                            key={i} 
                                            className="rounded-xl overflow-hidden aspect-[3/4] shadow-md hover:scale-[1.02] transition-transform duration-500 cursor-zoom-in" 
                                            style={{ animationDelay: `${i * 50}ms` }}
                                            onClick={(e) => { e.stopPropagation(); onImageClick?.(img); }}
                                        >
                                            <img src={img} className="w-full h-full object-cover" loading="lazy" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            // Stack View
                            <div className="relative w-48 h-64 mx-auto md:mx-0">
                                {shoot.images.slice(0, 3).map((img, i) => (
                                    <div 
                                        key={i}
                                        className="absolute inset-0 rounded-xl overflow-hidden shadow-xl border-4 border-white transition-all duration-500 ease-out group-hover:scale-105"
                                        style={{ 
                                            transform: `rotate(${i * 5 - 5}deg) translateY(${i * -5}px)`,
                                            zIndex: 3 - i,
                                            left: i * 8,
                                            top: i * 8
                                        }}
                                    >
                                        <img src={img} className="w-full h-full object-cover" loading="lazy" />
                                        {/* Hover Overlay */}
                                        {i === 0 && (
                                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <span className="bg-white/90 text-black text-[10px] font-bold uppercase tracking-widest px-3 py-2 rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-transform">
                                                    View Collection
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {shoot.images.length > 3 && (
                                    <div 
                                        className="absolute -right-4 -bottom-4 bg-white text-black text-xs font-bold rounded-full w-10 h-10 flex items-center justify-center shadow-lg z-20 border border-zinc-100"
                                        style={{ transform: `rotate(10deg)` }}
                                    >
                                        +{shoot.images.length - 3}
                                    </div>
                                )}
                            </div>
                        )}
                     </div>
                 ) : (
                     <div className="w-full h-32 border-2 border-dashed border-zinc-200 rounded-xl flex items-center justify-center text-zinc-300">
                         <span className="text-xs uppercase tracking-widest font-bold">No Images</span>
                     </div>
                 )}
              </div>

            </div>
          );
        })}
      </div>

       <style jsx>{`
        .ease-spring {
            transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1);
        }
      `}</style>
    </div>
  );
};
