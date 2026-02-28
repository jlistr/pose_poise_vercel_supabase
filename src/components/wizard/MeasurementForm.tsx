import React, { useState, useEffect } from 'react';
import { Ruler, Info, ChevronDown, ArrowRight } from 'lucide-react';
import { Profile } from '@/types';

type FitCategory = 'menswear' | 'womenswear' | 'universal';
type HeightUnit = 'cm' | 'ft';

interface MeasurementFormProps {
  initialProfile: Profile;
  onSave: (data: Partial<Profile>) => void;
  onCancel: () => void;
}

export const MeasurementForm: React.FC<MeasurementFormProps> = ({ initialProfile, onSave, onCancel }) => {
  const [fitCategory, setFitCategory] = useState<FitCategory>(initialProfile.fitPreference || 'universal');
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [heightUnit, setHeightUnit] = useState<HeightUnit>('cm');

  // Height specific state for imperial inputs
  const [heightFt, setHeightFt] = useState('');
  const [heightIn, setHeightIn] = useState('');

  // Local state for the form, mapping standard Profile fields to inputs
  // Note: Some DB fields map to form state (e.g. chest/bust use same input based on cat)
  const [formData, setFormData] = useState<Partial<Profile>>({
    ...initialProfile,
    name: initialProfile.name || '',
    instagram: initialProfile.instagram || '',
    height: initialProfile.height || '',
    weight: initialProfile.weight || '',
    bust: initialProfile.bust || '',
    waist: initialProfile.waist || '',
    hips: initialProfile.hips || '',
    shoeSize: initialProfile.shoeSize || '',
    hairColor: initialProfile.hairColor || '',
    eyeColor: initialProfile.eyeColor || '',
    // Add other fields as needed
  });

  // Initialize helper states based on loaded data
  useEffect(() => {
    // Basic heuristic to set initial unit if desired, or parse stored height string
    if (initialProfile.height && initialProfile.height.includes("'")) {
       setHeightUnit('ft');
       // Parse "5' 10"" -> 5, 10
       const parts = initialProfile.height.split("'");
       if (parts.length > 0) setHeightFt(parts[0].trim());
       if (parts.length > 1) setHeightIn(parts[1].replace('"', '').trim());
    }
  }, [initialProfile.height]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImperialHeightChange = (type: 'ft' | 'in', value: string) => {
    if (type === 'ft') setHeightFt(value);
    if (type === 'in') setHeightIn(value);
    
    const ft = type === 'ft' ? value : heightFt;
    const inch = type === 'in' ? value : heightIn;
    // Store localized string for now, or could normalize to CM here
    setFormData(prev => ({ ...prev, height: `${ft}' ${inch}"` }));
  };

  const handleSave = () => {
    onSave({ ...formData, fitPreference: fitCategory });
  };

  // --- Configuration Logic ---

  const getLabel = (field: string) => {
    if (field === 'bust') {
      if (fitCategory === 'menswear') return 'Chest';
      if (fitCategory === 'womenswear') return 'Bust';
      return 'Chest / Bust';
    }
    if (field === 'hips') {
      return fitCategory === 'menswear' ? 'Seat / Hips' : 'Hips';
    }
    if (field === 'waist') {
      return fitCategory === 'menswear' ? 'Waist (Low)' : 'Waist (Natural)';
    }
    return field.charAt(0).toUpperCase() + field.slice(1);
  };

  const isFieldVisible = (field: keyof Profile) => {
    const menswearHidden = ['cupSize', 'dressSize', 'underbust'];
    const womenswearHidden = ['suitSize', 'neck']; 
    
    // Safety check for unknown keys if loose typing
    if (fitCategory === 'menswear' && menswearHidden.includes(field)) return false;
    if (fitCategory === 'womenswear' && womenswearHidden.includes(field)) return false;
    
    // Default visible fields
    const standardFields = ['height', 'weight', 'bust', 'waist', 'hips', 'shoeSize', 'hairColor', 'eyeColor', 'neck', 'shoulder', 'sleeve', 'inseam'];
    return standardFields.includes(field) || (field === 'cupSize' && fitCategory !== 'menswear') || (field === 'dressSize' && fitCategory !== 'menswear');
  };

  // --- SVG Mannequin Subcomponent ---

  const MannequinVisual = () => {
    // Brand Colors for Mannequin
    const baseStroke = "#e4e4e7"; 
    const activeColor = "#c4b9a3"; // brand-gold
    const highlightColor = "#059669"; // emerald-600

    const isActive = (field: string) => focusedField === field || (field === 'bust' && focusedField === 'chest');

    // Waist Logic
    const isWaistActive = focusedField === 'waist';
    const showHighWaist = isWaistActive && fitCategory !== 'menswear';
    const showLowWaist = isWaistActive && fitCategory === 'menswear';

    return (
      <div className="w-full h-full relative drop-shadow-2xl">
      <svg viewBox="0 0 200 500" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style={{ maxHeight: '600px' }}>
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill={activeColor} />
          </marker>
        </defs>

        {/* Base Body Silhouette */}
        <path 
          d="M100,20 C115,20 125,25 130,35 L135,60 L165,70 C175,72 175,85 170,95 L165,180 L150,190 L145,260 C155,300 155,330 150,450 L130,480 L110,480 L105,330 L95,330 L90,480 L70,480 L50,450 C45,330 45,300 55,260 L50,190 L35,180 L30,95 C25,85 25,72 35,70 L65,60 L70,35 C75,25 85,20 100,20 Z" 
          fill="none" 
          stroke={baseStroke}
          strokeWidth="1.5"
        />

        {/* Dynamic Highlights */}
        {/* Neck */}
        <path 
          d="M70,35 Q100,45 130,35" 
          fill="none" 
          stroke={isActive('neck') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          strokeLinecap="round"
          className="transition-all duration-500"
        />

        {/* Shoulder */}
        <line 
          x1="35" y1="70" x2="165" y2="70" 
          stroke={isActive('shoulder') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          strokeDasharray="4,4"
          className="transition-all duration-500"
        />

        {/* Chest / Bust */}
        <path 
          d="M55,110 Q100,110 145,110" 
          fill="none" 
          stroke={isActive('bust') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          strokeLinecap="round"
          className="transition-all duration-500"
        />

        {/* Underbust */}
        <path 
          d="M58,135 Q100,135 142,135" 
          fill="none" 
          stroke={isActive('underbust') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          strokeDasharray="2,2"
          className="transition-all duration-500"
        />

        {/* High Waist (Natural) */}
        <path 
          d="M60,180 Q100,180 140,180" 
          fill="none" 
          stroke={showHighWaist ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          className="transition-all duration-500"
        />

        {/* Low Waist (Menswear) */}
        <path 
          d="M58,210 Q100,210 142,210" 
          fill="none" 
          stroke={showLowWaist ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          className="transition-all duration-500"
        />

        {/* Hips */}
        <path 
          d="M50,260 Q100,260 150,260" 
          fill="none" 
          stroke={isActive('hips') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          className="transition-all duration-500"
        />

        {/* Inseam */}
        <line 
          x1="100" y1="280" x2="100" y2="480" 
          stroke={isActive('inseam') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          strokeDasharray="4,4"
          className="transition-all duration-500"
        />

        {/* Sleeve */}
        <path 
          d="M165,70 L190,200" 
          fill="none" 
          stroke={isActive('sleeve') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          className="transition-all duration-500"
        />

        {/* Height */}
        <line 
          x1="10" y1="20" x2="10" y2="480" 
          stroke={isActive('height') ? activeColor : 'transparent'} 
          strokeWidth="2.5" 
          markerStart="url(#arrow)" markerEnd="url(#arrow)"
          className="transition-all duration-500"
        />
        
        {/* Simple visual dot indicator */}
        {focusedField && (
           <circle cx="100" cy="20" r="3" fill={activeColor} className="animate-pulse origin-center" />
        )}

        {/* Active Label Overlay - Minimalist */}
        {focusedField && (
          <g transform="translate(100, 420)">
            <rect x="-70" y="0" width="140" height="36" rx="18" fill="white" className="drop-shadow-lg" />
            <text x="0" y="22" textAnchor="middle" fill="black" className="font-sans text-[10px] font-bold uppercase tracking-[0.2em]">
              {getLabel(focusedField)}
            </text>
          </g>
        )}
      </svg>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full min-h-screen pt-12 pb-12 bg-[#f9f8f6] text-black transition-colors duration-500">
      
      {/* Page Header */}
      <div className="max-w-[1400px] mx-auto w-full px-6 mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-4">
            <span className="inline-block px-3 py-1 rounded-full border border-[#c4b9a3]/30 text-[10px] font-bold tracking-[0.2em] text-[#c4b9a3] bg-[#c4b9a3]/5">
                IDENTITY FORM 01
            </span>
            <h1 className="text-5xl md:text-6xl font-serif font-medium leading-[0.9]">
              Architect Your <br/> <span className="italic text-[#c4b9a3]">Physical Narrative</span>
            </h1>
          </div>

          <div className="bg-white p-1.5 rounded-full border border-zinc-200 flex shadow-sm">
            {(['menswear', 'universal', 'womenswear'] as FitCategory[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setFitCategory(cat)}
                className={`px-6 py-3 rounded-full text-[10px] font-bold tracking-[0.15em] transition-all duration-300 uppercase ${
                  fitCategory === cat
                    ? 'bg-black text-white shadow-md'
                    : 'text-zinc-400 hover:text-black hover:bg-zinc-50'
                }`}
              >
                {cat === 'universal' ? 'All Gender' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto w-full px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
        
        {/* Left Column: Form Inputs */}
        <div className="lg:col-span-7 space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150">
          
          <div className="bg-white rounded-[2.5rem] p-10 md:p-12 shadow-2xl border border-zinc-100">
            <div className="flex items-center justify-between mb-12">
              <h2 className="text-3xl font-serif italic">Core Measurements</h2>
              <div className="h-px flex-1 mx-8 bg-zinc-100"></div>
              <Info size={16} className="text-zinc-300" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
              
              {/* Height Field with Toggle */}
              <div className="group">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Height</label>
                  <div className="flex bg-zinc-100 rounded-full p-0.5">
                    <button 
                        onClick={() => setHeightUnit('cm')}
                        className={`px-3 py-1 rounded-full text-[9px] font-bold tracking-wider transition-all ${heightUnit === 'cm' ? 'bg-white shadow-sm text-black' : 'text-zinc-400'}`}
                    >CM</button>
                    <button 
                        onClick={() => setHeightUnit('ft')}
                        className={`px-3 py-1 rounded-full text-[9px] font-bold tracking-wider transition-all ${heightUnit === 'ft' ? 'bg-white shadow-sm text-black' : 'text-zinc-400'}`}
                    >FT</button>
                  </div>
                </div>
                
                {heightUnit === 'cm' ? (
                    <div className="relative">
                        <input
                        type="number"
                        name="height"
                        value={formData.height}
                        onChange={handleInputChange}
                        onFocus={() => setFocusedField('height')}
                        placeholder="180"
                        className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl placeholder:text-zinc-300"
                        />
                        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400 tracking-widest">CM</span>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="relative">
                            <input
                            type="number"
                            value={heightFt}
                            onChange={(e) => {
                                handleImperialHeightChange('ft', e.target.value);
                                setFocusedField('height');
                            }}
                            onFocus={() => setFocusedField('height')}
                            placeholder="5"
                            className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl placeholder:text-zinc-300"
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400 tracking-widest">FT</span>
                        </div>
                        <div className="relative">
                            <input
                            type="number"
                            value={heightIn}
                            onChange={(e) => {
                                handleImperialHeightChange('in', e.target.value);
                                setFocusedField('height');
                            }}
                            onFocus={() => setFocusedField('height')}
                            placeholder="10"
                            className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl placeholder:text-zinc-300"
                            />
                            <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400 tracking-widest">IN</span>
                        </div>
                    </div>
                )}
              </div>

              <div className="group">
                <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Weight</label>
                <div className="relative">
                  <input
                    type="number"
                    name="weight"
                    value={formData.weight || ''}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('weight')}
                    placeholder="75"
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl placeholder:text-zinc-300"
                  />
                  <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-400 tracking-widest">KG</span>
                </div>
              </div>

              {/* Dynamic Fields */}
              {isFieldVisible('bust') && (
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#c4b9a3] mb-3 flex items-center gap-2">
                    {getLabel('bust')}
                  </label>
                  <input
                    type="number"
                    name="bust"
                    value={formData.bust}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('bust')}
                    placeholder="Circumference"
                    className="w-full h-20 px-6 rounded-2xl bg-white border border-zinc-200 focus:border-[#c4b9a3] focus:ring-0 transition-all text-3xl font-serif font-medium placeholder:text-zinc-200"
                  />
                </div>
              )}

              {isFieldVisible('waist') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">{getLabel('waist')}</label>
                  <input
                    type="number"
                    name="waist"
                    value={formData.waist}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('waist')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}

              {isFieldVisible('hips') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">{getLabel('hips')}</label>
                  <input
                    type="number"
                    name="hips"
                    value={formData.hips}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('hips')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}

               {isFieldVisible('inseam') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Inseam</label>
                  <input
                    type="number"
                    name="inseam"
                    value={formData.inseam}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('inseam')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}

              {isFieldVisible('shoulder') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Shoulder</label>
                  <input
                    type="number"
                    name="shoulder"
                    value={formData.shoulder}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('shoulder')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}
              
              {isFieldVisible('sleeve') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Sleeve</label>
                  <input
                    type="number"
                    name="sleeve"
                    value={formData.sleeve}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('sleeve')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}

              {/* Specialized Fields */}
              {isFieldVisible('neck') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Neck</label>
                  <input
                    type="number"
                    name="neck"
                    value={formData.neck}
                    onChange={handleInputChange}
                    onFocus={() => setFocusedField('neck')}
                    className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl"
                  />
                </div>
              )}

              {isFieldVisible('cupSize') && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Cup Size</label>
                  <div className="relative">
                      <select
                          name="cupSize"
                          value={formData.cupSize}
                          onChange={handleInputChange}
                          onFocus={() => setFocusedField('bust')}
                          className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-2xl appearance-none"
                      >
                          <option value="">Select...</option>
                          {['A', 'B', 'C', 'D', 'DD', 'E', 'F'].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" size={16} />
                  </div>
                </div>
              )}

              <div className="md:col-span-2 grid grid-cols-2 gap-8">
                 <div className="group">
                    <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Hair Color</label>
                    <input
                        type="text"
                        name="hairColor"
                        value={formData.hairColor}
                        onChange={handleInputChange}
                        onFocus={() => setFocusedField('hairColor')}
                        className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-xl"
                    />
                 </div>
                 <div className="group">
                    <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Eye Color</label>
                    <input
                        type="text"
                        name="eyeColor"
                        value={formData.eyeColor}
                        onChange={handleInputChange}
                        onFocus={() => setFocusedField('eyeColor')}
                        className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-xl"
                    />
                 </div>
              </div>

               <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-3">Shoe Size (US)</label>
                    <input
                        type="text"
                        name="shoeSize"
                        value={formData.shoeSize}
                        onChange={handleInputChange}
                        onFocus={() => setFocusedField('shoeSize')}
                        className="w-full h-16 px-6 rounded-2xl bg-[#f9f8f6] border border-transparent focus:border-[#c4b9a3] focus:ring-0 transition-all font-serif text-xl"
                    />
               </div>

            </div>

            <div className="mt-12 pt-8 border-t border-zinc-100 flex flex-col md:flex-row gap-6">
               <button 
                  onClick={handleSave}
                  className="group flex-1 h-16 bg-black text-white rounded-full flex items-center justify-center gap-4 transition-all hover:scale-[1.01] hover:shadow-2xl"
               >
                  <span className="text-xs font-bold tracking-[0.2em]">
                    {initialProfile.height ? 'CONFIRM SPECIFICATIONS' : 'SAVE SPECIFICATIONS'}
                  </span>
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
               </button>
               <button 
                  onClick={onCancel}
                  className="px-10 h-16 text-zinc-400 font-bold text-[10px] tracking-[0.2em] hover:text-black transition-colors"
               >
                  CANCEL
               </button>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Visual */}
        <div className="lg:col-span-5 relative hidden lg:block animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
          <div className="sticky top-32 flex flex-col items-center">
            <div className="relative w-full aspect-[3/5] bg-[#fdfdfc] rounded-[4rem] border border-zinc-200 shadow-2xl p-12 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#c4b9a3]/5 opacity-50"></div>
                
                <div className="absolute top-8 left-0 right-0 text-center z-10">
                   <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#c4b9a3]">Anatomical Map</p>
                </div>

                <div className="z-10 w-full h-full">
                    <MannequinVisual />
                </div>
            </div>

            <div className="mt-10 text-center max-w-xs">
              <p className="font-serif italic text-lg text-black">
                {focusedField 
                  ? `Measuring the ${getLabel(focusedField).toLowerCase()}` 
                  : "Hover over the form to guide the visualizer."
                }
              </p>
              <p className="text-[10px] text-zinc-400 mt-2 font-medium tracking-wide">
                  {focusedField 
                    ? "Ensure tape is level and snug." 
                    : "Select a field to begin."}
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
