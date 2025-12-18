import React, { useState, useEffect } from 'react';
import { StoryboardState, ReferenceImage, GridType, AspectRatio, Resolution } from './types';
import { generateStoryboard } from './services/geminiService';
import { sliceImage } from './utils/imageProcessing';
import { ReferenceUploader } from './components/ReferenceUploader';

const App: React.FC = () => {
  const [state, setState] = useState<StoryboardState>({
    prompt: '',
    aspectRatio: '16:9',
    resolution: '2K',
    gridType: '2x2',
    referenceImages: [],
    isGenerating: false,
    error: null,
    generatedImageBase64: null,
    slicedPanels: []
  });

  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    // Check initial key status
    const checkKey = async () => {
      try {
        const key = await window.aistudio.hasSelectedApiKey();
        setHasKey(key);
      } catch (e) {
        console.error("Error checking API key", e);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    try {
      await window.aistudio.openSelectKey();
      const key = await window.aistudio.hasSelectedApiKey();
      setHasKey(key);
    } catch (e) {
      console.error(e);
      setState(s => ({...s, error: "Failed to select API key."}));
    }
  };

  const handleGenerate = async () => {
    if (!state.prompt.trim()) return;

    setState(prev => ({ 
      ...prev, 
      isGenerating: true, 
      error: null, 
      generatedImageBase64: null, 
      slicedPanels: [] 
    }));

    try {
      // 1. Generate Full Sheet
      const base64Image = await generateStoryboard(state);
      
      // 2. Slice Image
      const panels = await sliceImage(base64Image, state.gridType);

      setState(prev => ({
        ...prev,
        isGenerating: false,
        generatedImageBase64: base64Image,
        slicedPanels: panels
      }));

    } catch (err: any) {
      setState(prev => ({
        ...prev,
        isGenerating: false,
        error: err.message
      }));
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-neutral-200 flex flex-col md:flex-row overflow-hidden">
      
      {/* Sidebar Controls */}
      <aside className="w-full md:w-80 lg:w-96 bg-[#0a0a0a] border-r border-white/5 flex flex-col h-screen overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-white/5">
            <div className="flex items-center gap-2 mb-1">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-bold text-white">CB</div>
                <h1 className="text-lg font-semibold tracking-tight text-white">CineBoard AI</h1>
            </div>
            <p className="text-xs text-neutral-500">Professional Storyboard Generator</p>
        </div>

        {/* API Key Alert */}
        {!hasKey && (
          <div className="mx-6 mt-6 p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg">
             <p className="text-xs text-yellow-500 mb-2">Billing-enabled API key required for Veo/Pro models.</p>
             <button onClick={handleSelectKey} className="text-xs bg-yellow-600 hover:bg-yellow-500 text-black font-medium px-3 py-1.5 rounded w-full transition-colors">
               Select API Key
             </button>
             <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="block mt-2 text-[10px] text-center text-yellow-500/60 hover:text-yellow-500 underline">Billing Documentation</a>
          </div>
        )}

        <div className="p-6 space-y-8">
          
          {/* Prompt Section */}
          <div className="space-y-3">
             <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Director's Prompt</label>
             <textarea 
                className="w-full h-32 bg-neutral-900 border border-neutral-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all resize-none placeholder-neutral-600"
                placeholder="Describe the action, mood, camera angles, and lighting..."
                value={state.prompt}
                onChange={(e) => setState(s => ({...s, prompt: e.target.value}))}
             />
          </div>

          {/* Reference Uploader */}
          <ReferenceUploader 
            images={state.referenceImages}
            onAddImage={(img) => setState(s => ({...s, referenceImages: [...s.referenceImages, img]}))}
            onRemoveImage={(id) => setState(s => ({...s, referenceImages: s.referenceImages.filter(i => i.id !== id)}))}
            onAnalyze={(desc) => setState(s => ({...s, prompt: s.prompt + (s.prompt ? "\n\n" : "") + `Visual Context: ${desc}`}))}
          />

          {/* Settings Grid */}
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2">
                <label className="text-[10px] font-medium text-neutral-500 uppercase">Layout</label>
                <div className="flex bg-neutral-900 rounded-md p-1 border border-neutral-800">
                    {(['2x2', '3x3'] as GridType[]).map(t => (
                        <button
                          key={t}
                          onClick={() => setState(s => ({...s, gridType: t}))}
                          className={`flex-1 text-xs py-1.5 rounded-sm transition-all ${state.gridType === t ? 'bg-neutral-800 text-white shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>
             </div>

             <div className="space-y-2">
                <label className="text-[10px] font-medium text-neutral-500 uppercase">Resolution</label>
                <select 
                    value={state.resolution}
                    onChange={(e) => setState(s => ({...s, resolution: e.target.value as Resolution}))}
                    className="w-full bg-neutral-900 border border-neutral-800 text-xs text-white rounded-md p-1.5 focus:outline-none"
                >
                    <option value="1K">1K (Fast)</option>
                    <option value="2K">2K (HD)</option>
                    <option value="4K">4K (Ultra)</option>
                </select>
             </div>

             <div className="col-span-2 space-y-2">
                <label className="text-[10px] font-medium text-neutral-500 uppercase">Aspect Ratio</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                    {(['1:1', '3:4', '4:3', '9:16', '16:9'] as AspectRatio[]).map(ratio => (
                        <button
                            key={ratio}
                            onClick={() => setState(s => ({...s, aspectRatio: ratio}))}
                            className={`px-3 py-1.5 rounded text-xs border whitespace-nowrap transition-all ${state.aspectRatio === ratio ? 'border-indigo-500/50 bg-indigo-500/10 text-indigo-400' : 'border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700'}`}
                        >
                            {ratio}
                        </button>
                    ))}
                </div>
             </div>
          </div>
        </div>

        {/* Footer Action */}
        <div className="mt-auto p-6 border-t border-white/5 bg-[#0a0a0a] sticky bottom-0 z-10">
            <button
                onClick={handleGenerate}
                disabled={state.isGenerating || !hasKey || !state.prompt.trim()}
                className={`w-full py-3 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all
                    ${state.isGenerating ? 'bg-neutral-800 text-neutral-400 cursor-wait' : 
                      (!hasKey || !state.prompt.trim()) ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed' :
                      'bg-white text-black hover:bg-neutral-200 shadow-[0_0_15px_rgba(255,255,255,0.1)]'}
                `}
            >
                {state.isGenerating ? (
                    <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        Rendering Grid...
                    </>
                ) : (
                    <>
                        <span className="material-symbols-outlined text-lg">movie_filter</span>
                        Generate Storyboard
                    </>
                )}
            </button>
            {state.error && (
                <p className="mt-3 text-red-500 text-xs text-center">{state.error}</p>
            )}
        </div>
      </aside>

      {/* Main Preview Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
         <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900 via-[#050505] to-[#050505] -z-10"></div>
         
         {/* Top Bar (Tools usually go here, simplified for now) */}
         <div className="h-16 border-b border-white/5 flex items-center justify-between px-8">
            <div className="text-sm text-neutral-500">
                {state.slicedPanels.length > 0 ? `Generated ${state.slicedPanels.length} Panels` : 'Workspace'}
            </div>
            <div className="flex gap-4">
                 {/* Placeholder for download actions */}
            </div>
         </div>

         {/* Content Canvas */}
         <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            {state.slicedPanels.length === 0 && !state.isGenerating && (
                <div className="h-full flex flex-col items-center justify-center text-neutral-600 opacity-50">
                    <svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    <p className="text-sm">Configure your shots and start rendering</p>
                </div>
            )}

            {state.isGenerating && (
                 <div className="h-full flex flex-col items-center justify-center">
                    <div className="w-64 h-1 bg-neutral-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 animate-[loading_1.5s_ease-in-out_infinite] w-1/2"></div>
                    </div>
                    <p className="text-xs text-neutral-500 mt-4 animate-pulse">Gemini is envisioning your story...</p>
                 </div>
            )}

            {state.slicedPanels.length > 0 && (
                <div className="max-w-6xl mx-auto">
                    {/* Individual Slices Grid */}
                    <div className="mb-8">
                        <h2 className="text-white text-sm font-medium mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                            Sliced Panels
                        </h2>
                        <div className={`grid gap-4 ${state.gridType === '2x2' ? 'grid-cols-2' : 'grid-cols-3'}`}>
                            {state.slicedPanels.map((src, idx) => (
                                <div key={idx} className="group relative bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden shadow-2xl transition-transform hover:-translate-y-1 hover:shadow-indigo-500/10">
                                    <img src={src} alt={`Panel ${idx+1}`} className="w-full h-auto block" />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors pointer-events-none flex items-end p-4">
                                        <span className="text-white/0 group-hover:text-white/100 text-xs font-medium bg-black/50 px-2 py-1 rounded backdrop-blur transition-all transform translate-y-2 group-hover:translate-y-0">Shot {idx+1}</span>
                                    </div>
                                    <a href={src} download={`panel_${idx+1}.png`} className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-white text-white hover:text-black rounded-md opacity-0 group-hover:opacity-100 transition-all backdrop-blur">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                    </a>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Original Source */}
                    <div className="mt-12 border-t border-white/5 pt-8 opacity-60 hover:opacity-100 transition-opacity">
                        <h2 className="text-neutral-500 text-xs uppercase tracking-widest mb-4">Original Sheet</h2>
                        {state.generatedImageBase64 && (
                            <div className="rounded-lg overflow-hidden border border-neutral-800 inline-block">
                                <img src={state.generatedImageBase64} alt="Original Sheet" className="max-w-md w-full" />
                            </div>
                        )}
                    </div>
                </div>
            )}
         </div>
      </main>

      <style>{`
        @keyframes loading {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
};

export default App;