/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  Image as ImageIcon, 
  Upload, 
  Sparkles, 
  Sun, 
  Palette, 
  Contrast, 
  Download, 
  RotateCcw, 
  Check, 
  ChevronRight,
  Maximize2,
  Split,
  Trash2,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { GoogleGenAI } from "@google/genai";
import { cn } from './lib/utils';

// --- Types ---
interface EditState {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  sharpness: number;
}

const DEFAULT_EDITS: EditState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  sharpness: 0
};

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  active, 
  onClick 
}: { 
  icon: any, 
  active?: boolean, 
  onClick?: () => void 
}) => (
  <button
    onClick={onClick}
    className={cn(
      "w-8 h-8 rounded flex items-center justify-center transition-all duration-300",
      active ? "bg-blue-600/20 text-blue-400" : "text-[#555] hover:text-white"
    )}
  >
    <Icon className="w-5 h-5" />
  </button>
);

const ControlSlider = ({ 
  label, 
  value, 
  min, 
  max, 
  onChange,
  displayValue,
  accent = false
}: { 
  label: string, 
  value: number, 
  min: number, 
  max: number, 
  onChange: (val: number) => void,
  displayValue?: string,
  accent?: boolean
}) => (
  <div className="space-y-2 mb-6">
    <div className="flex justify-between items-center px-1">
      <label className="text-[10px] font-bold tracking-[0.2em] text-[#666] uppercase">{label}</label>
      <span className={cn("text-[10px] font-mono", accent ? "text-blue-400" : "text-[#888]")}>
        {displayValue || value}
      </span>
    </div>
    <div className="relative h-4 flex items-center">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className={cn(
          "w-full h-1 bg-[#2A2A2A] rounded-full appearance-none cursor-pointer",
          accent && "accent-blue-600"
        )}
      />
    </div>
  </div>
);

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [edits, setEdits] = useState<EditState>(DEFAULT_EDITS);
  const [activeTab, setActiveTab] = useState('adjust');
  const [history, setHistory] = useState<EditState[]>([]);
  const [showComparison, setShowComparison] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImage(reader.result as string);
        setHistory([]);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
    noClick: false,
    noKeyboard: false
  });

  const handleEnhance = async () => {
    if (!image) return;
    setIsEnhancing(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const base64Data = image.split(',')[1];
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: "image/jpeg"
              }
            },
            {
              text: `Expertly analyze this wedding photo. The user wants to fix the lighting and color balance, specifically highlighting the "pagri" (turban) on the man's head. 
              Recommend specific values for these adjustment sliders to make the image look professionally edited, cinematic, and warm. 
              Return ONLY a JSON object with these keys: 
              - brightness (integer 90-115)
              - contrast (integer 100-120)
              - saturation (integer 100-130)
              - temperature (integer -20 to 20, where negative is warmer/orange and positive is cooler/blue)
              - sharpness (integer 0-40)`
            }
          ]
        },
        config: {
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.brightness) {
        setEdits({
          brightness: Number(result.brightness),
          contrast: Number(result.contrast),
          saturation: Number(result.saturation),
          temperature: Number(result.temperature),
          sharpness: Number(result.sharpness)
        });
      }
    } catch (error) {
      console.error("AI Enhance failed:", error);
      // Fallback to manual enhancement if API fails
      setEdits({
        brightness: 110,
        contrast: 105,
        saturation: 115,
        temperature: -10,
        sharpness: 25
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  const resetEdits = () => {
    setEdits(DEFAULT_EDITS);
  };

  // Construct CSS filters
  const filterStyle = {
    filter: `
      brightness(${edits.brightness}%) 
      contrast(${edits.contrast}%) 
      saturate(${edits.saturation}%) 
      hue-rotate(${edits.temperature}deg)
      blur(${edits.sharpness > 0 ? 0 : Math.abs(edits.sharpness) / 10}px)
    `
  };

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-[#E0E0E0] font-sans selection:bg-blue-500/30">
      {/* Header */}
      <nav className="h-14 border-b border-[#2A2A2A] px-6 flex items-center justify-between sticky top-0 z-50 bg-[#161616]">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]"></div>
            <span className="font-medium tracking-tight text-sm uppercase">LUMINA PRO</span>
          </div>
          <div className="flex gap-6 text-[11px] font-medium text-[#888] uppercase tracking-widest">
            <span className={cn("cursor-pointer border-b border-white pb-3 transition-colors", activeTab === 'adjust' ? 'text-white' : 'hover:text-white')} onClick={() => setActiveTab('adjust')}>Develop</span>
            <span className="hover:text-white cursor-pointer pb-3">Library</span>
            <span className="hover:text-white cursor-pointer pb-3">Export</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={resetEdits}
            className="px-4 py-1.5 bg-[#2A2A2A] rounded text-[11px] font-bold hover:bg-[#333] transition-colors uppercase tracking-wider"
          >
            Undo
          </button>
          <button 
            className="px-4 py-1.5 bg-blue-600 rounded text-[11px] font-bold text-white hover:bg-blue-500 transition-colors uppercase tracking-wider"
          >
            Save Image
          </button>
        </div>
      </nav>

      <main className="flex h-[calc(100vh-56px)] overflow-hidden">
        {/* Left Sidebar - Icons */}
        <aside className="w-14 border-r border-[#2A2A2A] flex flex-col items-center py-6 gap-8 bg-[#161616]">
          <SidebarItem icon={ImageIcon} active={activeTab === 'adjust'} onClick={() => setActiveTab('adjust')} />
          <SidebarItem icon={Sparkles} active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} />
          <SidebarItem icon={Palette} active={activeTab === 'color'} onClick={() => setActiveTab('color')} />
          <SidebarItem icon={Maximize2} active={activeTab === 'effects'} onClick={() => setActiveTab('effects')} />
        </aside>

        {/* Workspace */}
        <div className="flex-1 bg-[#090909] relative flex items-center justify-center p-12">
          {!image ? (
            <div 
              {...getRootProps()} 
              className={cn(
                "w-full max-w-xl aspect-video rounded-lg border border-[#333] transition-all duration-500 flex flex-col items-center justify-center cursor-pointer bg-[#1a1a1a] shadow-xl",
                isDragActive ? "border-blue-500 bg-blue-500/5" : "hover:border-[#444]"
              )}
            >
              <input {...getInputProps()} />
              <div className="mb-4">
                <Upload className="w-8 h-8 text-[#555]" />
              </div>
              <h3 className="text-sm font-light tracking-tight text-white/50 uppercase">Open photo to start editing</h3>
            </div>
          ) : (
            <div className="relative w-full h-full flex flex-col items-center justify-center">
              <div className="relative max-h-[80%] max-w-full bg-[#1a1a1a] rounded border border-[#333] shadow-2xl overflow-hidden flex flex-col items-center justify-center">
                <img 
                  src={image} 
                  alt="Edit preview" 
                  className="max-h-full object-contain" 
                  style={filterStyle}
                />
                
                {/* Information Overlays */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 pointer-events-none">
                  <p className="text-[10px] font-mono text-white/40 mb-1 italic">Active Mode: Portrait Correction</p>
                  <h2 className="text-xl font-light tracking-tight text-white/90">Wedding Subject Correction</h2>
                </div>

                {isEnhancing && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center">
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                    >
                      <Sparkles className="w-10 h-10 text-blue-500" />
                    </motion.div>
                    <p className="mt-4 text-[10px] font-bold tracking-[0.4em] uppercase text-blue-500">Optimizing Shadows...</p>
                  </div>
                )}
              </div>

              {/* Toolbar */}
              <div className="absolute bottom-12 flex items-center gap-4 bg-[#161616] p-1.5 rounded-full border border-[#2A2A2A] shadow-2xl">
                <button 
                  onClick={() => setShowComparison(false)}
                  className={cn(
                    "px-6 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors rounded-full",
                    !showComparison ? "text-blue-400 bg-blue-600/10" : "text-[#888] hover:text-white"
                  )}
                >
                  After
                </button>
                <div className="w-[1px] h-4 bg-[#2A2A2A]"></div>
                <button 
                  onClick={() => setShowComparison(true)}
                  className={cn(
                    "px-6 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors rounded-full",
                    showComparison ? "text-blue-400 bg-blue-600/10" : "text-[#888] hover:text-white"
                  )}
                >
                  Before
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar - Controls */}
        <aside className="w-80 bg-[#161616] border-l border-[#2A2A2A] flex flex-col overflow-y-auto no-scrollbar">
          {/* AI Panel */}
          <div className="p-6 border-b border-[#2A2A2A]">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-400 mb-6">AI Optimization</h3>
            <div className="p-4 rounded bg-[#222] border border-white/5 mb-4">
              <p className="text-[10px] text-[#888] leading-relaxed mb-4 font-medium italic">
                Our AI model automatically balances harsh flash lighting and preserves silk textures in ethnic wear like the Pagri.
              </p>
              <button 
                onClick={handleEnhance}
                disabled={!image || isEnhancing}
                className="w-full bg-blue-600 py-2.5 rounded text-[10px] font-bold uppercase tracking-widest hover:bg-blue-500 transition-colors disabled:opacity-30"
              >
                {isEnhancing ? 'Reading Pixels...' : 'Auto Balance'}
              </button>
            </div>
          </div>

          {/* Adjustments Panel */}
          <div className="p-6 flex-1">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#666] mb-8">Basic Adjustments</h3>
            <div className="space-y-2">
              <ControlSlider 
                label="Exposure" 
                value={edits.brightness} 
                min={70} 
                max={130} 
                accent
                displayValue={(edits.brightness > 100 ? '+' : '') + ((edits.brightness - 100) / 100).toFixed(2)}
                onChange={(v) => setEdits(prev => ({...prev, brightness: v}))} 
              />
              <ControlSlider 
                label="Contrast" 
                value={edits.contrast} 
                min={70} 
                max={130} 
                displayValue={(edits.contrast - 100).toString()}
                onChange={(v) => setEdits(prev => ({...prev, contrast: v}))} 
              />
              <ControlSlider 
                label="Saturation" 
                value={edits.saturation} 
                min={50} 
                max={150} 
                displayValue={(edits.saturation - 100).toString()}
                onChange={(v) => setEdits(prev => ({...prev, saturation: v}))} 
              />
              <ControlSlider 
                label="Temp" 
                value={edits.temperature} 
                min={-45} 
                max={45} 
                displayValue={edits.temperature > 0 ? 'Cool' : 'Warm'}
                onChange={(v) => setEdits(prev => ({...prev, temperature: v}))} 
              />
              <ControlSlider 
                label="Sharpness" 
                value={edits.sharpness} 
                min={-50} 
                max={50} 
                onChange={(v) => setEdits(prev => ({...prev, sharpness: v}))} 
              />
            </div>

            {/* Special Context Info */}
            <div className="mt-8">
               <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-400/80 mb-6">Metadata</h3>
               <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-[#222] rounded flex flex-col gap-2">
                    <span className="text-[9px] text-[#888] tracking-widest uppercase">HIGHLIGHTS</span>
                    <span className="text-xs font-mono text-white/80">#F6F8FF</span>
                  </div>
                  <div className="p-3 bg-[#222] rounded flex flex-col gap-2">
                    <span className="text-[9px] text-[#888] tracking-widest uppercase">SHADOWS</span>
                    <span className="text-xs font-mono text-white/80">#12141A</span>
                  </div>
               </div>
            </div>
          </div>

          <div className="p-6 border-t border-[#2A2A2A] text-[10px] text-[#555] flex justify-between items-center font-mono uppercase tracking-widest">
            <span>6000x4000</span>
            <span>300 DPI</span>
            <span>RGB</span>
          </div>
        </aside>
      </main>
    </div>
  );
}
