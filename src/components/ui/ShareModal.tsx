import React, { useState } from 'react';
import { X, Copy, QrCode, Mail, Check, ExternalLink } from 'lucide-react';
import QRCode from 'react-qr-code';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  username: string;
  customDomain?: string;
  profileName: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({ 
  isOpen, 
  onClose, 
  username, 
  customDomain,
  profileName
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');

  if (!isOpen) return null;

  // Prioritize custom domain if available
  const url = customDomain 
    ? `https://${customDomain}`
    : `https://${username}.poseandpoise.studio`;

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleEmail = () => {
    const subject = `Portfolio: ${profileName}`;
    const body = `View my portfolio here: ${url}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl scale-100 animate-in zoom-in-95 duration-300">
        
        <div className="p-4 border-b border-zinc-100 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-900">Share Portfolio</h2>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
            <X size={18} className="text-zinc-400" />
          </button>
        </div>

        <div className="p-6 space-y-6">
            
            {/* Toggle */}
            <div className="flex p-1 bg-zinc-100 rounded-xl">
                <button 
                  onClick={() => setActiveTab('link')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === 'link' ? 'bg-white shadow-sm text-black' : 'text-zinc-500 hover:text-black'}`}
                >
                    Link
                </button>
                <button 
                  onClick={() => setActiveTab('qr')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wide rounded-lg transition-all ${activeTab === 'qr' ? 'bg-white shadow-sm text-black' : 'text-zinc-500 hover:text-black'}`}
                >
                    QR Code
                </button>
            </div>

            {activeTab === 'link' ? (
                <div className="space-y-4 animate-in slide-in-from-left-4 fade-in duration-300">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Your URL</label>
                        <div className="flex items-center gap-2 p-3 bg-zinc-50 border border-zinc-200 rounded-xl group hover:border-zinc-300 transition-colors">
                            <span className="flex-1 text-sm font-mono truncate text-zinc-700 select-all">{url}</span>
                            <button 
                                onClick={handleCopy}
                                className="p-2 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-zinc-200 shadow-sm"
                                title="Copy to clipboard"
                            >
                                {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} className="text-zinc-400 group-hover:text-black" />}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button 
                            onClick={() => window.open(url, '_blank')}
                            className="flex items-center justify-center gap-2 py-3 border border-zinc-200 rounded-xl text-xs font-bold uppercase hover:bg-zinc-50 transition-colors"
                        >
                            <ExternalLink size={14} /> Open
                        </button>
                        <button 
                            onClick={handleEmail}
                            className="flex items-center justify-center gap-2 py-3 border border-zinc-200 rounded-xl text-xs font-bold uppercase hover:bg-zinc-50 transition-colors"
                        >
                            <Mail size={14} /> Email
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center space-y-4 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div className="p-4 bg-white border border-zinc-200 rounded-2xl shadow-sm">
                        <QRCode value={url} size={160} />
                    </div>
                    <p className="text-center text-xs text-zinc-400 w-3/4">Scan to view {profileName}'s portfolio instantly.</p>
                </div>
            )}

        </div>
      </div>
    </div>
  );
};
