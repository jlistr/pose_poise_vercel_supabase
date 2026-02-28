import React, { useState, useEffect } from 'react';
import { X, Sparkles, Wand2, Check, RefreshCw, AlertCircle, Search, Square, Quote, ArrowUpCircle, CheckCircle2 } from 'lucide-react';
import { Shoot, Profile } from '@/types';
import { PortfolioSettings } from './PortfolioRenderer';

interface AIEnhancementModalProps {
  isOpen: boolean;
  onClose: () => void;
  shoots: Shoot[];
  profile?: Profile;
  settings: PortfolioSettings;
  onRemoveDuplicates?: (indices: number[]) => void;
  onApplySuggestions?: (heroIndex: number, highlightIndices: number[]) => void;
  library?: { id: string | number; url: string }[];
  onApplyCuration?: (curatedShoots: any[], heroUrl?: string, highlightedUrls?: string[]) => void;
}

interface AIAnalysis {
  summary: string;
  theme?: string;
  imageQuality: {
    status: 'excellent' | 'good' | 'needs_work';
    details: string;
    upscaleRecommendation: string[];
  };
  highlightIndices?: number[];
  heroIndex?: number;
  duplicateIndices: number[]; // Ensure this is always defined or optional
  layoutSuggestions?: string[];
  careerAlignment: string;
  suggestedAutomations?: {
    heroIndex: number;
    highlightIndices: number[];
    rationale: string;
  };
  curatedShoots?: {
    name: string;
    images: string[];
    vibes: string[];
    rationale: string;
  }[];
  heroUrl?: string;
  highlightedUrls?: string[];
  bioSuggestion?: string;
}

export const AIEnhancementModal: React.FC<AIEnhancementModalProps> = ({ 
  isOpen, onClose, shoots, profile, settings, 
  onRemoveDuplicates, onApplySuggestions, onApplyCuration, 
  library = [] 
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);
  const [customInstructions, setCustomInstructions] = useState('');
  const abortControllerRef = React.useRef<AbortController | null>(null);

  useEffect(() => {
    if (isOpen && !analysis && !isAnalyzing) {
      runAnalysis();
    }
  }, [isOpen]);

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setError(null);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Analyze the ENTIRE library
      const allUrls = library.map(i => i.url);
      
      const response = await fetch('/api/enhance-portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
            imageUrls: allUrls,
            profile,
            settings,
            customInstructions 
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error('Failed to analyze portfolio');
      }

      const data: AIAnalysis = await response.json();
      setAnalysis(data); // Changed from setSuggestions to setAnalysis
    } catch (err: any) {
      if (err.name === 'AbortError') {
          console.log("Portfolio analysis aborted");
      } else {
          console.error('Enhancement error:', err);
          setError('The AI was unable to curate your library. Please try again or refine your goal.');
      }
    } finally {
      setIsAnalyzing(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopAI = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsAnalyzing(false);
    }
  };

  const handleCleanup = async () => {
    if (!analysis?.duplicateIndices?.length || !onRemoveDuplicates) return;
    setIsCleaning(true);
    try {
      await onRemoveDuplicates(analysis.duplicateIndices);
      // Update local analysis to clear duplicates once handled
      setAnalysis(prev => prev ? { ...prev, duplicateIndices: [] } : null);
    } catch (err) {
      console.error("Cleanup failed:", err);
    } finally {
      setIsCleaning(false);
    }
  };

  const handleApplyAutomations = () => {
     if (!analysis?.suggestedAutomations || !onApplySuggestions) return;
     setIsApplying(true);
     try {
       onApplySuggestions(analysis.suggestedAutomations.heroIndex, analysis.suggestedAutomations.highlightIndices);
       setHasApplied(true);
     } catch (err) {
       console.error("Failed to apply automations", err);
     } finally {
       setIsApplying(false);
     }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={onClose} />
      
      {/* Main Container - Dark & Crisp */}
      <div className="relative w-full max-w-3xl bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col min-h-[600px] border border-slate-800 animate-in zoom-in-95 duration-500">
        
        {/* Decorative Background Glows */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-30">
            <div className="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] bg-blue-500/20 blur-[120px] rounded-full mix-blend-screen animate-pulse duration-[4s]" />
            <div className="absolute -bottom-[20%] -right-[10%] w-[70%] h-[70%] bg-purple-500/20 blur-[120px] rounded-full mix-blend-screen animate-pulse duration-[5s]" />
        </div>

        {/* Close Button */}
        <button onClick={onClose} className="absolute top-8 right-8 z-50 text-slate-400 hover:text-white transition-colors">
            <X size={24} />
        </button>

        {/* Content Area */}
        <div className="relative z-10 flex-1 flex flex-col">
            
            {/* Initial State / Input */}
            {!analysis && !isAnalyzing && !error && (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-8">
                     <div className="p-4 bg-white/5 rounded-2xl border border-white/10 shadow-2xl">
                        <Sparkles size={32} className="text-white" />
                     </div>
                     <h2 className="text-4xl md:text-5xl font-semibold text-white tracking-tight leading-tight">
                        Refine Your Narrative
                     </h2>
                     <p className="text-lg text-slate-400 max-w-lg font-light leading-relaxed">
                        Let AI analyze your visual story and align it with your industry goals. Seamlessly integrating structure into your creative chaos.
                     </p>
                     
                     <div className="w-full max-w-md space-y-4 pt-8">
                        <textarea 
                            value={customInstructions}
                            onChange={(e) => setCustomInstructions(e.target.value)}
                            placeholder="Optional: Focus on 'Editorial High Fashion' or 'Commercial Lifestyle'..."
                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-5 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none h-24"
                        />
                        <button 
                            onClick={() => runAnalysis()}
                            className="w-full py-4 bg-white text-black hover:bg-slate-200 rounded-full font-bold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                        >
                            Start Analysis
                        </button>
                     </div>
                </div>
            )}

            {/* Loading State */}
            {isAnalyzing && (
                <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-8">
                     <div className="relative">
                        <div className="w-16 h-16 border-4 border-slate-700 border-t-white rounded-full animate-spin" />
                        <Sparkles size={20} className="absolute inset-0 m-auto text-white animate-pulse" />
                     </div>
                     <h2 className="text-2xl font-semibold text-white tracking-tight animate-pulse">
                        Curating your portfolio...
                     </h2>
                     <p className="text-sm font-bold uppercase tracking-widest text-slate-500">
                        Analyzing Composition • Checking Consistency • Optimizing Layout
                     </p>
                     <button onClick={handleStopAI} className="mt-8 text-xs font-bold uppercase tracking-widest text-red-400 hover:text-red-300">
                        Stop Analysis
                     </button>
                </div>
            )}

            {/* Results State */}
            {analysis && (
                <div className="flex-1 flex flex-col p-8 md:p-12 overflow-y-auto">
                    <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-700">
                         
                         {/* Badge */}
                         {analysis.theme && (
                            <div className="inline-flex items-center space-x-2 px-4 py-1.5 bg-white/5 border border-white/10 rounded-full backdrop-blur-md">
                                <Sparkles size={12} className="text-blue-400" />
                                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300">
                                    Curated Theme: {analysis.theme}
                                </span>
                            </div>
                         )}

                         {/* Highlight Text */}
                         <div className="space-y-6 max-w-2xl">
                             <div className="flex items-center justify-center space-x-2 text-slate-500 mb-2">
                                <Quote size={20} className="opacity-50" />
                                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">The Insight</span>
                             </div>
                             
                             <h3 className="text-2xl md:text-3xl font-serif text-white leading-relaxed font-light italic">
                                "{analysis.summary}"
                             </h3>

                             <p className="text-sm text-slate-400 leading-relaxed max-w-xl mx-auto border-t border-slate-800 pt-6 mt-6">
                                <span className="text-blue-400 font-bold uppercase tracking-widest text-xs block mb-2">Strategic Alignment</span>
                                {analysis.careerAlignment}
                             </p>
                         </div>
                         
                         {/* Stats Row */}
                         <div className="grid grid-cols-2 gap-4 w-full max-w-lg mt-8">
                             <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 text-left">
                                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Quality Score</div>
                                <div className={`text-lg font-bold ${
                                    analysis.imageQuality.status === 'excellent' ? 'text-green-400' : 'text-orange-400'
                                }`}>
                                    {analysis.imageQuality.status.charAt(0).toUpperCase() + analysis.imageQuality.status.slice(1)}
                                </div>
                             </div>
                             <div className="p-4 bg-slate-800/50 rounded-2xl border border-slate-700/50 text-left">
                                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Layout Suggestions</div>
                                <div className="text-lg font-bold text-white">
                                    {analysis.layoutSuggestions?.length || 0} Optimizations
                                </div>
                             </div>
                         </div>

                         {/* Actions */}
                         <div className="flex flex-col md:flex-row items-center gap-4 pt-8 w-full max-w-md">
                            {analysis.curatedShoots && (
                                <button 
                                    onClick={() => {
                                        if (onApplyCuration && analysis.curatedShoots) {
                                            onApplyCuration(analysis.curatedShoots, analysis.heroUrl, analysis.highlightedUrls);
                                            setHasApplied(true);
                                        }
                                    }}
                                    disabled={hasApplied}
                                    className="flex-1 w-full py-4 bg-white text-black hover:bg-slate-200 disabled:bg-green-500 disabled:text-white rounded-full font-bold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] flex items-center justify-center space-x-2"
                                >
                                    {hasApplied ? <Check size={18} /> : <Sparkles size={18} />}
                                    <span>{hasApplied ? 'Applied' : 'Apply Curation'}</span>
                                </button>
                            )}
                            
                            <button 
                                onClick={() => {
                                    setAnalysis(null);
                                    setHasApplied(false);
                                }}
                                className="px-6 py-4 rounded-full border border-slate-700 text-slate-400 hover:text-white hover:border-white transition-colors text-xs font-bold uppercase tracking-widest"
                            >
                                Try Again
                            </button>
                         </div>
                    </div>

                    {/* Feedback Toast */}
                    {hasApplied && (
                        <div className="absolute top-8 left-0 right-0 mx-auto w-fit px-6 py-2 bg-green-500/20 border border-green-500/50 text-green-400 rounded-full text-xs font-bold uppercase tracking-widest backdrop-blur-md animate-in slide-in-from-top-4 fade-in">
                            Changes Applied Successfully
                        </div>
                    )}
                </div>
            )}
            
            {/* Error State */}
            {error && (
                 <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
                    <AlertCircle size={48} className="text-red-400" />
                    <h3 className="text-xl font-semibold text-white">Analysis Failed</h3>
                    <p className="text-slate-400">{error}</p>
                    <button 
                        onClick={() => { setError(null); runAnalysis(); }}
                        className="px-8 py-3 bg-white text-black rounded-full font-bold uppercase tracking-widest hover:bg-slate-200"
                    >
                        Retry
                    </button>
                 </div>
            )}

        </div>
      </div>
    </div>
  );
};
