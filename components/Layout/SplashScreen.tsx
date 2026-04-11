import React from 'react';
import { Image as ImageIcon, Film, Layers, ArrowRight } from 'lucide-react';

interface SplashScreenProps {
  onStart: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-between px-6 py-16">

      {/* Logo + titre */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-2xl shadow-violet-500/40">
            <span className="text-white text-4xl font-black">i</span>
          </div>
          {/* Decorative dots */}
          <div className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-fuchsia-500 opacity-70" />
          <div className="absolute -bottom-2 -left-2 w-3 h-3 rounded-full bg-violet-500 opacity-50" />
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-black text-white tracking-tight">Imugi Studio</h1>
          <p className="text-gray-400 mt-2 text-base">Editeur photo & video professionnel</p>
        </div>

        {/* Features */}
        <div className="w-full max-w-xs space-y-3 mt-4">
          {[
            { icon: <ImageIcon size={18} className="text-violet-400" />, title: 'Modifier les photos', desc: '12 filtres, recadrage, reglages' },
            { icon: <Film size={18} className="text-blue-400" />, title: 'Editer les videos', desc: 'Rogner, filtrer, exporter' },
            { icon: <Layers size={18} className="text-fuchsia-400" />, title: 'Monter les videos', desc: 'Fusionner plusieurs videos' },
          ].map(f => (
            <div key={f.title} className="flex items-center gap-3 bg-gray-900/80 rounded-2xl px-4 py-3">
              <div className="w-9 h-9 rounded-xl bg-gray-800 flex items-center justify-center shrink-0">
                {f.icon}
              </div>
              <div>
                <p className="text-white text-sm font-semibold">{f.title}</p>
                <p className="text-gray-500 text-xs">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bouton Commencer */}
      <div className="w-full max-w-xs">
        <button
          onClick={onStart}
          className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold rounded-2xl py-4 text-lg flex items-center justify-center gap-3 shadow-xl shadow-violet-500/30 hover:opacity-95 active:scale-95 transition-all"
        >
          Commencer
          <ArrowRight size={22} />
        </button>
        <p className="text-center text-gray-700 text-xs mt-3">
          Aucune inscription requise
        </p>
      </div>

    </div>
  );
};
