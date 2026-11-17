import React from 'react';
import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#16191f] border border-[#d4af37] text-white px-6 py-3 rounded-full text-xs sm:text-sm font-bold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200 gold-border-glow">
      <div className="w-5 h-5 rounded-full bg-[#d4af37] text-black flex items-center justify-center flex-shrink-0">
        <Check className="w-3.5 h-3.5 stroke-[3]" />
      </div>
      <span>{message}</span>
    </div>
  );
};

