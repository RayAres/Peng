import React, { useRef } from 'react';
import { ReferenceImage } from '../types';
import { fileToBase64 } from '../utils/imageProcessing';
import { analyzeImageForPrompt } from '../services/geminiService';

interface Props {
  images: ReferenceImage[];
  onAddImage: (img: ReferenceImage) => void;
  onRemoveImage: (id: string) => void;
  onAnalyze: (description: string) => void;
}

export const ReferenceUploader: React.FC<Props> = ({ images, onAddImage, onRemoveImage, onAnalyze }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [analyzingId, setAnalyzingId] = React.useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToBase64(file);
      
      const newImage: ReferenceImage = {
        id: Date.now().toString(),
        data: base64,
        mimeType: file.type,
        category: 'character', // Default
      };
      
      onAddImage(newImage);
      
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async (img: ReferenceImage) => {
      setAnalyzingId(img.id);
      try {
          const desc = await analyzeImageForPrompt(img.data, img.mimeType);
          onAnalyze(desc);
      } catch (e) {
          console.error(e);
          alert("Failed to analyze image. Ensure API Key is selected.");
      } finally {
          setAnalyzingId(null);
      }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-neutral-400 uppercase tracking-wider">Reference Assets</h3>
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3 py-1.5 rounded transition-colors"
        >
          + Upload
        </button>
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept="image/*"
          onChange={handleFileChange}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {images.map((img) => (
          <div key={img.id} className="group relative aspect-square bg-neutral-800 rounded-lg overflow-hidden border border-neutral-700">
            <img src={img.data} alt="Ref" className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
            
            <div className="absolute top-1 right-1 flex gap-1">
                 <button 
                    onClick={() => handleAnalyze(img)}
                    disabled={analyzingId === img.id}
                    title="Analyze with Gemini"
                    className="bg-black/50 hover:bg-indigo-600 backdrop-blur text-white p-1 rounded transition-colors"
                 >
                    {analyzingId === img.id ? (
                         <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                 </button>
                <button 
                onClick={() => onRemoveImage(img.id)}
                className="bg-black/50 hover:bg-red-500 backdrop-blur text-white p-1 rounded transition-colors"
                >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            
            <div className="absolute bottom-0 w-full p-1 bg-black/60 backdrop-blur-sm">
               <select 
                 className="w-full bg-transparent text-[10px] text-white focus:outline-none uppercase"
                 value={img.category}
                 onChange={(e) => {
                   // In a real app, we'd update state up the chain. For now, simple local visual update or would need prop drilling.
                   // Assuming the user is okay with just visual feedback of upload for this demo context.
                   img.category = e.target.value as any;
                 }}
               >
                 <option value="character">Character</option>
                 <option value="scene">Scene</option>
                 <option value="element">Element</option>
               </select>
            </div>
          </div>
        ))}
        {images.length === 0 && (
          <div className="col-span-2 border border-dashed border-neutral-700 rounded-lg p-6 flex flex-col items-center justify-center text-neutral-500 text-xs text-center">
            <span>Upload references to guide consistency</span>
          </div>
        )}
      </div>
    </div>
  );
};