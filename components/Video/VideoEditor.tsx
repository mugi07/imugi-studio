import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload, Download, Play, Pause, Scissors, Layers, SlidersHorizontal,
  ChevronLeft, Film, Plus, Trash2, RotateCcw, Check, AlertCircle, Loader2
} from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

// ---- TYPES ----
type Tab = 'trim' | 'filters' | 'merge';

interface VideoFile {
  id: string;
  name: string;
  url: string;
  duration: number;
}

// ---- FILTRES VIDEO ----
const VIDEO_FILTERS = [
  { id: 'normal',  name: 'Normal',  filter: 'none' },
  { id: 'vivid',   name: 'Vivid',   filter: 'saturate(1.8) contrast(1.1)' },
  { id: 'bw',      name: 'N&B',     filter: 'grayscale(1)' },
  { id: 'vintage', name: 'Vintage', filter: 'sepia(0.5) contrast(1.1) brightness(0.9)' },
  { id: 'warm',    name: 'Warm',    filter: 'hue-rotate(-20deg) saturate(1.3)' },
  { id: 'cool',    name: 'Cool',    filter: 'hue-rotate(20deg) saturate(1.2)' },
  { id: 'fade',    name: 'Fade',    filter: 'brightness(1.1) saturate(0.7) contrast(0.9)' },
];

const formatTime = (s: number): string => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

export const VideoEditor: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [activeTab, setTab] = useState<Tab>('trim');
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState(VIDEO_FILTERS[0]);
  const [mergeList, setMergeList] = useState<VideoFile[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [loadingFfmpeg, setLoadingFfmpeg] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mergeInputRef = useRef<HTMLInputElement>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  // Charger FFmpeg
  const loadFFmpeg = useCallback(async () => {
    if (ffmpegLoaded || loadingFfmpeg) return;
    setLoadingFfmpeg(true);
    try {
      const ffmpeg = new FFmpeg();
      ffmpeg.on('progress', ({ progress: p }) => {
        setProgress(Math.round(p * 100));
      });
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      ffmpegRef.current = ffmpeg;
      setFfmpegLoaded(true);
    } catch (err) {
      console.error('FFmpeg load error:', err);
      setError('Impossible de charger le processeur video. Verifiez votre connexion.');
    } finally {
      setLoadingFfmpeg(false);
    }
  }, [ffmpegLoaded, loadingFfmpeg]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setVideoFile(file);
    setTrimStart(0);
    setTrimEnd(0);
    setIsPlaying(false);
    e.target.value = '';
    // Precharger FFmpeg en arriere-plan
    loadFFmpeg();
  };

  const handleMergeAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newVideos: VideoFile[] = files.map(f => ({
      id: `${Date.now()}-${f.name}`,
      name: f.name,
      url: URL.createObjectURL(f),
      duration: 0,
    }));
    setMergeList(prev => [...prev, ...newVideos]);
    e.target.value = '';
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      v.pause();
    } else {
      if (v.currentTime < trimStart || v.currentTime > trimEnd) {
        v.currentTime = trimStart;
      }
      v.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleVideoLoad = () => {
    const v = videoRef.current;
    if (!v) return;
    setDuration(v.duration);
    setTrimEnd(v.duration);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    // Arreter au point de fin du trim
    if (v.currentTime >= trimEnd) {
      v.pause();
      setIsPlaying(false);
    }
  };

  // Rogner la video
  const handleTrim = async () => {
    if (!videoFile || !ffmpegRef.current) {
      if (!ffmpegLoaded) {
        setError('FFmpeg pas encore charge. Attendez...');
        await loadFFmpeg();
        return;
      }
      return;
    }
    setProcessing(true);
    setProgress(0);
    setError('');
    try {
      const ffmpeg = ffmpegRef.current;
      await ffmpeg.writeFile('input.mp4', await fetchFile(videoFile));
      const start = trimStart.toFixed(2);
      const dur = (trimEnd - trimStart).toFixed(2);
      await ffmpeg.exec([
        '-i', 'input.mp4',
        '-ss', start,
        '-t', dur,
        '-c', 'copy',
        'output.mp4'
      ]);
      const data = await ffmpeg.readFile('output.mp4') as Uint8Array;
      const blob = new Blob([data], { type: 'video/mp4' });
      await saveOrShareVideo(blob);
    } catch (err: any) {
      setError('Erreur lors du rognage: ' + (err.message || ''));
    } finally {
      setProcessing(false);
    }
  };

  // Fusionner les videos
  const handleMerge = async () => {
    if (mergeList.length < 2) {
      setError('Ajoutez au moins 2 videos pour fusionner.');
      return;
    }
    if (!ffmpegRef.current) {
      setError('FFmpeg pas encore charge.');
      return;
    }
    setProcessing(true);
    setProgress(0);
    setError('');
    try {
      const ffmpeg = ffmpegRef.current;
      const listLines: string[] = [];

      for (let i = 0; i < mergeList.length; i++) {
        const resp = await fetch(mergeList[i].url);
        const buf = await resp.arrayBuffer();
        const fname = `v${i}.mp4`;
        await ffmpeg.writeFile(fname, new Uint8Array(buf));
        listLines.push(`file '${fname}'`);
      }

      const listContent = listLines.join('\n');
      await ffmpeg.writeFile('list.txt', listContent);

      await ffmpeg.exec([
        '-f', 'concat',
        '-safe', '0',
        '-i', 'list.txt',
        '-c', 'copy',
        'merged.mp4'
      ]);

      const data = await ffmpeg.readFile('merged.mp4') as Uint8Array;
      const blob = new Blob([data], { type: 'video/mp4' });
      await saveOrShareVideo(blob);
    } catch (err: any) {
      setError('Erreur lors de la fusion: ' + (err.message || ''));
    } finally {
      setProcessing(false);
    }
  };

  const saveOrShareVideo = async (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    if (Capacitor.isNativePlatform()) {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const fname = `imugi_video_${Date.now()}.mp4`;
        await Filesystem.writeFile({
          path: fname,
          data: base64,
          directory: Directory.Documents,
        });
        await Share.share({ title: 'Video editee par Imugi', url, files: [] });
      };
      reader.readAsDataURL(blob);
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.download = `imugi_video_${Date.now()}.mp4`;
      a.click();
    }
  };

  // ---- RENDU ----
  if (!videoSrc) {
    return (
      <div className="min-h-screen bg-gray-950 flex flex-col">
        <div className="flex items-center gap-3 px-4 pt-12 pb-4">
          <button onClick={onBack} className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white">
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-lg font-bold text-white">Editeur Video</h1>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 gap-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-full aspect-video max-w-xs border-2 border-dashed border-gray-700 rounded-2xl flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-violet-500 transition-colors"
          >
            <div className="w-16 h-16 rounded-2xl bg-gray-900 flex items-center justify-center">
              <Film size={28} className="text-gray-500" />
            </div>
            <p className="text-gray-400 text-sm text-center">Appuyez pour importer<br />une video</p>
          </div>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full max-w-xs bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2"
          >
            <Upload size={18} />
            Choisir une video
          </button>

          <p className="text-gray-600 text-xs text-center">
            Formats supportes : MP4, MOV, AVI, WebM
          </p>
        </div>

        <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={handleFileSelect} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-12 pb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setVideoSrc(null); setVideoFile(null); setMergeList([]); }}
            className="p-2 rounded-xl bg-gray-900 text-gray-400 hover:text-white"
          >
            <ChevronLeft size={20} />
          </button>
          <h1 className="text-base font-bold text-white">Editeur Video</h1>
        </div>
        {activeTab === 'trim' && (
          <button
            onClick={handleTrim}
            disabled={processing || loadingFfmpeg}
            className="flex items-center gap-1.5 bg-violet-600 text-white font-semibold rounded-xl px-4 py-2 text-sm hover:bg-violet-500 disabled:opacity-50"
          >
            {processing ? <Loader2 size={15} className="animate-spin" /> : <Scissors size={15} />}
            Rogner
          </button>
        )}
        {activeTab === 'merge' && mergeList.length >= 2 && (
          <button
            onClick={handleMerge}
            disabled={processing || loadingFfmpeg}
            className="flex items-center gap-1.5 bg-violet-600 text-white font-semibold rounded-xl px-4 py-2 text-sm hover:bg-violet-500 disabled:opacity-50"
          >
            {processing ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            Fusionner
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mx-4 flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mb-2">
          <AlertCircle size={15} className="text-red-400 shrink-0" />
          <p className="text-red-400 text-sm">{error}</p>
          <button onClick={() => setError('')} className="ml-auto"><X size={14} className="text-red-400" /></button>
        </div>
      )}

      {/* Processing bar */}
      {(processing || loadingFfmpeg) && (
        <div className="mx-4 mb-2 bg-gray-900 rounded-xl p-3">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-gray-400">
              {loadingFfmpeg ? 'Chargement FFmpeg...' : `Traitement... ${progress}%`}
            </span>
          </div>
          <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-violet-500 transition-all rounded-full"
              style={{ width: loadingFfmpeg ? '30%' : `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Video player */}
      <div className="flex-1 flex items-center justify-center px-4 py-2 min-h-0">
        <div className="relative w-full max-w-sm">
          <video
            ref={videoRef}
            src={videoSrc}
            style={{
              filter: selectedFilter.filter === 'none' ? undefined : selectedFilter.filter,
              maxHeight: '38vh',
              width: '100%',
              borderRadius: '12px',
              objectFit: 'contain',
              background: '#000',
            }}
            onLoadedMetadata={handleVideoLoad}
            onTimeUpdate={handleTimeUpdate}
            playsInline
          />
          <button
            onClick={togglePlay}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm text-white p-3 rounded-full hover:bg-black/80"
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
          </button>
        </div>
      </div>

      {/* Time display */}
      <div className="px-4 pb-1 flex justify-between text-xs text-gray-500">
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 px-2">
        {([
          { id: 'trim',    label: 'Rogner',  icon: <Scissors size={15} /> },
          { id: 'filters', label: 'Filtres', icon: <Layers size={15} /> },
          { id: 'merge',   label: 'Fusionner', icon: <Plus size={15} /> },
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
      <div className="h-40 overflow-hidden">

        {/* TRIM */}
        {activeTab === 'trim' && (
          <div className="px-4 py-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-14">Debut</span>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={trimStart}
                onChange={e => {
                  const v = Number(e.target.value);
                  setTrimStart(Math.min(v, trimEnd - 0.5));
                  if (videoRef.current) videoRef.current.currentTime = v;
                }}
                className="flex-1 accent-violet-500 h-1"
              />
              <span className="text-xs text-gray-400 w-10 text-right">{formatTime(trimStart)}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 w-14">Fin</span>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={trimEnd}
                onChange={e => {
                  const v = Number(e.target.value);
                  setTrimEnd(Math.max(v, trimStart + 0.5));
                }}
                className="flex-1 accent-violet-500 h-1"
              />
              <span className="text-xs text-gray-400 w-10 text-right">{formatTime(trimEnd)}</span>
            </div>
            <div className="text-center text-xs text-gray-500">
              Duree selectionnee : {formatTime(trimEnd - trimStart)}
            </div>
          </div>
        )}

        {/* FILTRES */}
        {activeTab === 'filters' && (
          <div className="flex gap-3 overflow-x-auto px-4 py-3 h-full items-center">
            {VIDEO_FILTERS.map(f => (
              <button
                key={f.id}
                onClick={() => setSelectedFilter(f)}
                className="flex flex-col items-center gap-1.5 shrink-0"
              >
                <div
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 bg-gray-900 flex items-center justify-center transition-all ${
                    selectedFilter.id === f.id ? 'border-violet-500 scale-105' : 'border-transparent'
                  }`}
                >
                  <Film size={20} className="text-gray-600" style={{ filter: f.filter }} />
                </div>
                <span className={`text-xs ${selectedFilter.id === f.id ? 'text-violet-400 font-semibold' : 'text-gray-500'}`}>
                  {f.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* MERGE */}
        {activeTab === 'merge' && (
          <div className="px-4 py-3 h-full overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-400">Videos a fusionner ({mergeList.length})</p>
              <button
                onClick={() => mergeInputRef.current?.click()}
                className="flex items-center gap-1 bg-violet-600/20 text-violet-400 rounded-lg px-3 py-1.5 text-xs"
              >
                <Plus size={13} /> Ajouter
              </button>
            </div>
            {mergeList.length === 0 ? (
              <p className="text-gray-600 text-xs text-center py-4">
                Ajoutez au moins 2 videos pour les fusionner
              </p>
            ) : (
              <div className="space-y-2">
                {mergeList.map((v, i) => (
                  <div key={v.id} className="flex items-center gap-2 bg-gray-900 rounded-xl px-3 py-2">
                    <Film size={14} className="text-gray-500 shrink-0" />
                    <span className="text-xs text-gray-300 flex-1 truncate">{v.name}</span>
                    <button
                      onClick={() => setMergeList(prev => prev.filter(x => x.id !== v.id))}
                      className="text-gray-600 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Change video */}
      <div className="px-4 pb-6 pt-1">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-2.5 rounded-xl bg-gray-900 text-gray-400 text-sm hover:bg-gray-800 flex items-center justify-center gap-2"
        >
          <Upload size={15} />
          Changer de video
        </button>
      </div>

      <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={handleFileSelect} />
      <input ref={mergeInputRef} type="file" accept="video/*" multiple className="hidden" onChange={handleMergeAdd} />
    </div>
  );
};
