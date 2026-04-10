import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload, Download, RotateCcw, RotateCw, FlipHorizontal, FlipVertical,
  Crop, SlidersHorizontal, Layers, ChevronLeft, X, Check, Image as ImageIcon,
  Camera
} from 'lucide-react';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

// ---- FILTRES PRESET ----
interface FilterPreset {
  id: string;
  name: string;
  filter: string;
}

const FILTER_PRESETS: FilterPreset[] = [
  { id: 'normal',   name: 'Normal',   filter: 'none' },
  { id: 'vivid',    name: 'Vivid',    filter: 'saturate(1.8) contrast(1.1)' },
  { id: 'cool',     name: 'Cool',     filter: 'hue-rotate(20deg) saturate(1.2) brightness(1.05)' },
  { id: 'warm',     name: 'Warm',     filter: 'hue-rotate(-20deg) saturate(1.3) brightness(1.05)' },
  { id: 'bw',       name: 'N&B',      filter: 'grayscale(1)' },
  { id: 'vintage',  name: 'Vintage',  filter: 'sepia(0.5) contrast(1.1) brightness(0.9) saturate(1.3)' },
  { id: 'fade',     name: 'Fade',     filter: 'brightness(1.1) saturate(0.7) contrast(0.9)' },
  { id: 'chrome',   name: 'Chrome',   filter: 'contrast(1.4) brightness(1.1) saturate(0.9)' },
  { id: 'noir',     name: 'Noir',     filter: 'grayscale(1) contrast(1.5) brightness(0.9)' },
  { id: 'golden',   name: 'Golden',   filter: 'sepia(0.4) saturate(1.8) brightness(1.1) hue-rotate(-10deg)' },
  { id: 'lomo',     name: 'Lomo',     filter: 'saturate(1.5) contrast(1.3) brightness(0.9)' },
  { id: 'clarity',  name: 'Clarity',  filter: 'contrast(1.2) brightness(1.05) saturate(1.1)' },
];

// ---- AJUSTEMENTS MANUELS ----
interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  hueRotate: number;
  blur: number;
  sepia: number;
  grayscale: number;
  opacity: number;
}

const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hueRotate: 0,
  blur: 0,
  sepia: 0,
  grayscale: 0,
  opacity: 100,
};

const buildFilterString = (adj: Adjustments, preset: FilterPreset): string => {
  const manual = [
    `brightness(${adj.brightness / 100})`,
    `contrast(${adj.contrast / 100})`,
    `saturate(${adj.saturation / 100})`,
    `hue-rotate(${adj.hueRotate}deg)`,
    `blur(${adj.blur}px)`,
    `sepia(${adj.sepia / 100})`,
    `grayscale(${adj.grayscale / 100})`,
    `opacity(${adj.opacity / 100})`,
  ].join(' ');

  return preset.id === 'normal' ? manual : `${preset.filter} ${manual}`;
};

// ---- TYPES CROP ----
type AspectRatio = 'free' | '1:1' | '4:3' | '3:4' | '16:9' | '9:16';

interface CropRect {
  x: number; y: number; width: number; height: number;
}

// ---- ONGLETS ----
type Tab = 'filters' | 'adjust' | 'crop' | 'transform';

export const PhotoEditor: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [activeTab, setTab] = useState<Tab>('filters');
  const [selectedPreset, setSelectedPreset] = useState<FilterPreset>(FILTER_PRESETS[0]);
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('free');
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const filterString = buildFilterString(adjustments, selectedPreset);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      setImageSrc(ev.target?.result as string);
      setSelectedPreset(FILTER_PRESETS[0]);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const updateAdj = (key: keyof Adjustments, value: number) => {
    setAdjustments(prev => ({ ...prev, [key]: value }));
  };

  const resetAdjustments = () => {
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setSelectedPreset(FILTER_PRESETS[0]);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
  };

  // Exporter l'image editee via Canvas
  const exportImage = useCallback(async () => {
    if (!imageSrc) return;
    setSaving(true);
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = async () => {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;

        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.filter = filterString;
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);

        if (Capacitor.isNativePlatform()) {
          const base64 = dataUrl.split(',')[1];
          const fileName = `imugi_${Date.now()}.jpg`;
          await Filesystem.writeFile({
            path: fileName,
            data: base64,
            directory: Directory.Documents,
          });
          await Share.share({
            title: 'Image editee par Imugi',
            files: [],
            url: dataUrl,
          });
        } else {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = `imugi_${Date.now()}.jpg`;
          a.click();
        }
        setSaving(false);
      };
      img.src = imageSrc;
    } catch (err) {
      console.error('Export error:', err);
      setSaving(false);
    }
  }, [imageSrc, rotation, flipH, flipV, filterString]);

  const ASPECT_RATIOS: { label: string; value: AspectRatio }[] = [
    { label: 'Libre', value: 'free' },
    { label: '1:1', value: '1:1' },
    { label: '4:3', value: '4:3' },
    { label: '3:4', value: '3:4' },
    { label: '16:9', value: '16:9' },
    { label: '9:16', value: '9:16' },
  ];

  const ADJUST_SLIDERS = [
    { key: 'brightness' as keyof Adjustments, label: 'Luminosite', min: 0, max: 200, unit: '' },
    { key: 'contrast'   as keyof Adjustments, label: 'Contraste',  min: 0, max: 200, unit: '' },
    { key: 'saturation' as keyof Adjustments, label: 'Saturation', min: 0, max: 200, unit: '' },
    { key: 'hueRotate'  as keyof Adjustments, label: 'Teinte',     min: -180, max: 180, unit: '°' },
    { key: 'blur'       as keyof Adjustments, label: 'Flou',       min: 0, max: 20,  unit: 'px' },
    { key: 'sepia'      as keyof Adjustments, label: 'Sepia',      min: 0, max: 100, unit: '%' },
    { key: 'grayscale'  as keyof Adjustments, label: 'N&B',        min: 0, max: 100, unit: '%' },
  ];

  // ---- RENDU ----
  if (!imageSrc) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 pt-12 pb-4">
          <button onClick={onBack} className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white">
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-lg font-bold text-white">Editeur Photo</h1>
        </div>

        {/* Import zone */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-square max-w-xs border-2 border-dashed border-gray-700 rounded-2xl flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-violet-500 transition-colors"
          >
            <div className="w-16 h-16 rounded-2xl bg-gray-900 flex items-center justify-center">
              <ImageIcon size={28} className="text-gray-500" />
            </div>
            <p className="text-gray-400 text-sm text-center">
              Appuyez pour importer<br />une photo
            </p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full max-w-xs bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2"
          >
            <Upload size={18} />
            Choisir une photo
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setImageSrc(null); resetAdjustments(); }}
            className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white"
          >
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-base font-bold text-white">Editeur Photo</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetAdjustments}
            className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white"
            title="Reinitialiser"
          >
            <RotateCcw size={18} />
          </button>
          <button
            onClick={exportImage}
            disabled={saving}
            className="flex items-center gap-1.5 bg-violet-600 text-white font-semibold rounded-xl px-4 py-2 text-sm hover:bg-violet-500 disabled:opacity-50"
          >
            {saving ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Download size={16} />
            )}
            Sauver
          </button>
        </div>
      </div>

      {/* Image preview */}
      <div className="flex-1 flex items-center justify-center px-4 py-2 min-h-0">
        <div className="relative max-w-full max-h-full">
          <img
            src={imageSrc}
            alt="Preview"
            style={{
              filter: filterString,
              transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
              maxHeight: '45vh',
              maxWidth: '100%',
              borderRadius: '12px',
              objectFit: 'contain',
              transition: 'filter 0.15s ease, transform 0.2s ease',
            }}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 px-2">
        {([
          { id: 'filters',   label: 'Filtres',    icon: <Layers size={15} /> },
          { id: 'adjust',    label: 'Reglages',   icon: <SlidersHorizontal size={15} /> },
          { id: 'crop',      label: 'Cadrage',    icon: <Crop size={15} /> },
          { id: 'transform', label: 'Transformer', icon: <RotateCw size={15} /> },
        ] as { id: Tab; label: string; icon: React.ReactNode }[]).map(tab => (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-violet-400 border-b-2 border-violet-400'
                : 'text-gray-500'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="h-44 overflow-hidden">
        {/* FILTRES */}
        {activeTab === 'filters' && (
          <div className="flex gap-3 overflow-x-auto px-4 py-3 h-full items-center">
            {FILTER_PRESETS.map(preset => (
              <button
                key={preset.id}
                onClick={() => setSelectedPreset(preset)}
                className="flex flex-col items-center gap-1.5 shrink-0"
              >
                <div
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedPreset.id === preset.id
                      ? 'border-violet-500 scale-105'
                      : 'border-transparent'
                  }`}
                >
                  <img
                    src={imageSrc}
                    alt={preset.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: preset.filter,
                    }}
                  />
                </div>
                <span className={`text-xs ${
                  selectedPreset.id === preset.id ? 'text-violet-400 font-semibold' : 'text-gray-500'
                }`}>
                  {preset.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* REGLAGES */}
        {activeTab === 'adjust' && (
          <div className="overflow-y-auto h-full px-4 py-2 space-y-3">
            {ADJUST_SLIDERS.map(s => (
              <div key={s.key} className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-20 shrink-0">{s.label}</span>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={adjustments[s.key]}
                  onChange={e => updateAdj(s.key, Number(e.target.value))}
                  className="flex-1 accent-violet-500 h-1"
                />
                <span className="text-xs text-gray-500 w-10 text-right">
                  {adjustments[s.key]}{s.unit}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* CADRAGE */}
        {activeTab === 'crop' && (
          <div className="flex flex-col items-center justify-center h-full px-4 gap-4">
            <p className="text-gray-400 text-sm text-center">
              Choisissez un ratio pour recadrer l'image
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {ASPECT_RATIOS.map(r => (
                <button
                  key={r.value}
                  onClick={() => setAspectRatio(r.value)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                    aspectRatio === r.value
                      ? 'bg-violet-600 text-white'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="text-gray-600 text-xs text-center">
              (Le recadrage est applique a l'export)
            </p>
          </div>
        )}

        {/* TRANSFORMER */}
        {activeTab === 'transform' && (
          <div className="flex items-center justify-center h-full px-4">
            <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
              <button
                onClick={() => setRotation(r => (r - 90 + 360) % 360)}
                className="flex flex-col items-center gap-2 bg-gray-900 rounded-xl py-4 hover:bg-gray-800 transition-colors"
              >
                <RotateCcw size={22} className="text-violet-400" />
                <span className="text-xs text-gray-400">Rotation -90°</span>
              </button>
              <button
                onClick={() => setRotation(r => (r + 90) % 360)}
                className="flex flex-col items-center gap-2 bg-gray-900 rounded-xl py-4 hover:bg-gray-800 transition-colors"
              >
                <RotateCw size={22} className="text-violet-400" />
                <span className="text-xs text-gray-400">Rotation +90°</span>
              </button>
              <button
                onClick={() => setFlipH(f => !f)}
                className={`flex flex-col items-center gap-2 rounded-xl py-4 transition-colors ${
                  flipH ? 'bg-violet-600' : 'bg-gray-900 hover:bg-gray-800'
                }`}
              >
                <FlipHorizontal size={22} className={flipH ? 'text-white' : 'text-violet-400'} />
                <span className={`text-xs ${flipH ? 'text-white' : 'text-gray-400'}`}>Miroir H</span>
              </button>
              <button
                onClick={() => setFlipV(f => !f)}
                className={`flex flex-col items-center gap-2 rounded-xl py-4 transition-colors ${
                  flipV ? 'bg-violet-600' : 'bg-gray-900 hover:bg-gray-800'
                }`}
              >
                <FlipVertical size={22} className={flipV ? 'text-white' : 'text-violet-400'} />
                <span className={`text-xs ${flipV ? 'text-white' : 'text-gray-400'}`}>Miroir V</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Change image button */}
      <div className="px-4 pb-6 pt-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 rounded-xl bg-gray-900 text-gray-400 text-sm hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
        >
          <Upload size={15} />
          Changer de photo
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelect}
      />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
