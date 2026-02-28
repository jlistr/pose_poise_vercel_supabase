import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { TheStory } from '@/components/dashboard/TheStory';
import { Shoot } from '@/types';

interface StoryOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  shoots: Shoot[];
  title: string;
  onEdit?: (shoot: Shoot) => void;
  onAdd?: () => void;
  isEditable?: boolean;
}

export const StoryOverlay: React.FC<StoryOverlayProps> = ({ isOpen, onClose, shoots, title, onEdit, onAdd, isEditable }) => {
  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-white text-black overflow-y-auto animate-in fade-in duration-300">
       <div className="w-full max-w-4xl mx-auto px-6 py-12 md:py-24">
          
          {/* Header */}
          <div className="text-center space-y-4 mb-16 relative">
             <button 
               onClick={onClose}
               className="absolute right-0 top-0 p-3 bg-zinc-50 hover:bg-zinc-100 rounded-full transition-colors"
             >
                <X size={24} className="text-black" />
             </button>

             <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-zinc-400">The Journey of</span>
             <h1 className="text-4xl md:text-6xl font-serif tracking-tighter uppercase">{title}</h1>
             <div className="w-12 h-px bg-zinc-200 mx-auto mt-4" />
          </div>

          <TheStory 
             shoots={shoots} 
             onAdd={onAdd || (() => {})} 
             layout="vertical"
             onEdit={onEdit}
             isEditable={isEditable}
          />

          <div className="text-center mt-24 pb-12">
             <button 
                onClick={onClose}
                className="text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-black border-b border-transparent hover:border-black transition-all"
             >
                Close Story
             </button>
          </div>
       </div>
    </div>
  );
};
