export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
export type Resolution = '1K' | '2K' | '4K';
export type GridType = '2x2' | '3x3';

export interface ReferenceImage {
  id: string;
  data: string; // Base64
  mimeType: string;
  category: 'character' | 'scene' | 'element';
}

export interface StoryboardState {
  prompt: string;
  aspectRatio: AspectRatio;
  resolution: Resolution;
  gridType: GridType;
  referenceImages: ReferenceImage[];
  isGenerating: boolean;
  error: string | null;
  generatedImageBase64: string | null;
  slicedPanels: string[]; // Blob URLs
}

// Extend window for the specific API key selection method
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}