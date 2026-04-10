import React from 'react';
import { Image as ImageIcon, Download } from 'lucide-react';
import { Button } from './Button';

interface ImageDisplayProps {
  src: string | null;
  label: string;
  placeholder?: string;
  onDownload?: () => void;
  isPlaceholder?: boolean;
}

export const ImageDisplay: React.FC<ImageDisplayProps> = ({ 
  src, 
  label, 
  placeholder = "Aucune image",
  onDownload,
  isPlaceholder = false
}) => {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">{label}</h3>
        {src && onDownload && (
          <Button 
            variant="secondary" 
            onClick={onDownload}
            className="!py-1 !px-2 text-xs h-8"
            icon={<Download className="w-3 h-3" />}
          >
            Sauvegarder
          </Button>
        )}
      </div>
      
      <div className="relative flex-1 min-h-[300px] bg-slate-100 border-2 border-dashed border-slate-300 rounded-xl overflow-hidden flex items-center justify-center group">
        {src ? (
          <img 
            src={src} 
            alt={label} 
            className="w-full h-full object-contain bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-white" 
          />
        ) : (
          <div className="text-center p-6 text-slate-400">
            <div className="bg-slate-200 p-4 rounded-full inline-flex mb-3">
              <ImageIcon className="w-8 h-8" />
            </div>
            <p className="text-sm font-medium">{placeholder}</p>
          </div>
        )}
      </div>
    </div>
  );
};