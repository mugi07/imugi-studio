import React from 'react';
import { Image as ImageIcon, Film, Layers, ChevronLeft } from 'lucide-react';

interface HomeScreenProps {
  onOpenPhotoEditor: () => void;
  onOpenVideoEditor: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenPhotoEditor,
  onOpenVideoEditor,
}) => {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-12 pb-2 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
          <span className="text-white font-black text-base">i</span>
        </div>
        <div>
          <h1 className="text-white font-bold text-base leading-tight">Imugi Studio</h1>
          <p className="text-gray-500 text-xs">Que voulez-vous faire ?</p>
        </div>
      </div>

      {/* Main actions */}
      <div className="px-4 pt-6 space-y-4 flex-1">

        {/* Modifier photo */}
        <button
          onClick={onOpenPhotoEditor}
          className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-2xl p-5 flex items-center gap-4 hover:opacity-95 active:scale-95 transition-all shadow-xl shadow-violet-500/25"
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <ImageIcon size={28} className="text-white" />
          </div>
          <div className="text-left flex-1">
            <p className="text-white font-bold text-lg">Modifier une photo</p>
            <p className="text-white/70 text-sm mt-0.5">Filtres · Recadrage · Reglages · Rotation</p>
          </div>
        </button>

        {/* Editer / Monter video */}
        <button
          onClick={onOpenVideoEditor}
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-2xl p-5 flex items-center gap-4 hover:opacity-95 active:scale-95 transition-all shadow-xl shadow-blue-500/25"
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Film size={28} className="text-white" />
          </div>
          <div className="text-left flex-1">
            <p className="text-white font-bold text-lg">Editer une video</p>
            <p className="text-white/70 text-sm mt-0.5">Rogner · Filtres · Exporter</p>
          </div>
        </button>

        <button
          onClick={onOpenVideoEditor}
          className="w-full bg-gradient-to-r from-pink-600 to-rose-500 rounded-2xl p-5 flex items-center gap-4 hover:opacity-95 active:scale-95 transition-all shadow-xl shadow-pink-500/25"
        >
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Layers size={28} className="text-white" />
          </div>
          <div className="text-left flex-1">
            <p className="text-white font-bold text-lg">Monter des videos</p>
            <p className="text-white/70 text-sm mt-0.5">Fusionner plusieurs videos en une</p>
          </div>
        </button>

        {/* Features grid */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          {[
            { label: '12 filtres', icon: '✨', desc: 'photo' },
            { label: 'Rogner',    icon: '✂️',  desc: 'video' },
            { label: 'Fusionner', icon: '🎬',  desc: 'videos' },
            { label: 'Crop',      icon: '📐',  desc: 'image' },
            { label: 'Rotation',  icon: '🔄',  desc: 'image' },
            { label: 'Export',    icon: '💾',  desc: 'galerie' },
          ].map(f => (
            <div key={f.label} className="bg-gray-900 rounded-xl p-3 text-center">
              <div className="text-xl mb-1">{f.icon}</div>
              <p className="text-white text-xs font-semibold">{f.label}</p>
              <p className="text-gray-600 text-xs">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 pb-8 pt-4 text-center">
        <p className="text-gray-700 text-xs">Imugi Studio v1.0 · 100% local · Aucune IA</p>
      </div>
    </div>
  );
};
