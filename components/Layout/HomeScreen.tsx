import React from 'react';
import { Image as ImageIcon, Film, LogOut, User } from 'lucide-react';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface HomeScreenProps {
  user: SupabaseUser | null;
  onOpenPhotoEditor: () => void;
  onOpenVideoEditor: () => void;
  onSignOut: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  onOpenPhotoEditor,
  onOpenVideoEditor,
  onSignOut,
}) => {
  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Utilisateur';
  const avatarLetter = displayName[0]?.toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-12 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {user?.user_metadata?.avatar_url ? (
            <img
              src={user.user_metadata.avatar_url}
              alt="avatar"
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">{avatarLetter}</span>
            </div>
          )}
          <div>
            <p className="text-white font-semibold text-sm">{displayName}</p>
            <p className="text-gray-500 text-xs">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={onSignOut}
          className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white transition-colors"
          title="Deconnexion"
        >
          <LogOut size={18} />
        </button>
      </div>

      {/* App title */}
      <div className="px-4 mb-8 mt-4 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 mb-4 shadow-2xl shadow-violet-500/30">
          <span className="text-white text-3xl font-bold">i</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Imugi Studio</h1>
        <p className="text-gray-400 text-sm mt-1">Editeur photo & video</p>
      </div>

      {/* Main actions */}
      <div className="px-4 space-y-4 flex-1">
        {/* Photo Editor */}
        <button
          onClick={onOpenPhotoEditor}
          className="w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-2xl p-5 flex items-center gap-4 hover:opacity-95 active:scale-98 transition-all shadow-lg shadow-violet-500/20"
        >
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <ImageIcon size={24} className="text-white" />
          </div>
          <div className="text-left">
            <p className="text-white font-bold text-base">Editeur Photo</p>
            <p className="text-white/70 text-sm">Filtres, recadrage, reglages</p>
          </div>
          <div className="ml-auto">
            <div className="flex flex-col gap-1">
              {['Filtres', 'Crop', 'Rotation'].map(f => (
                <span key={f} className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded-full">{f}</span>
              ))}
            </div>
          </div>
        </button>

        {/* Video Editor */}
        <button
          onClick={onOpenVideoEditor}
          className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-5 flex items-center gap-4 hover:opacity-95 active:scale-98 transition-all shadow-lg shadow-blue-500/20"
        >
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <Film size={24} className="text-white" />
          </div>
          <div className="text-left">
            <p className="text-white font-bold text-base">Editeur Video</p>
            <p className="text-white/70 text-sm">Rogner, fusionner, filtres</p>
          </div>
          <div className="ml-auto">
            <div className="flex flex-col gap-1">
              {['Trim', 'Merge', 'Filtres'].map(f => (
                <span key={f} className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded-full">{f}</span>
              ))}
            </div>
          </div>
        </button>

        {/* Features grid */}
        <div className="grid grid-cols-3 gap-3 mt-2">
          {[
            { label: '12 filtres', icon: '✨', desc: 'photo' },
            { label: 'Rogner', icon: '✂️', desc: 'video' },
            { label: 'Fusionner', icon: '🎬', desc: 'videos' },
            { label: 'Crop', icon: '📐', desc: 'image' },
            { label: 'Rotation', icon: '🔄', desc: 'image' },
            { label: 'Export', icon: '💾', desc: 'galerie' },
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
        <p className="text-gray-700 text-xs">Imugi Studio v1.0 — Editeur local, aucune IA</p>
      </div>
    </div>
  );
};
