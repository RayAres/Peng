import { GoogleGenAI } from "@google/genai";
import { StoryboardState } from "../types";

const extractBase64Data = (dataUrl: string) => {
  // Helper to ensure we get just the base64 part
  return dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
};

// This helper extracts mime type specifically from a Data URL string (e.g. "data:image/png;base64,...")
const extractMimeTypeFromDataUrl = (dataUrl: string) => {
  const match = dataUrl.match(/^data:(.*?);base64,/);
  return match ? match[1] : 'image/png'; // Default or empty
};

export const generateStoryboard = async (state: StoryboardState): Promise<string> => {
  // 1. Ensure API Key
  const hasKey = await window.aistudio.hasSelectedApiKey();
  if (!hasKey) {
    throw new Error("API Key not selected. Please select a paid key.");
  }

  // 2. Init Client (Create new instance per call to ensure latest key)
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // 3. Prepare Prompt
  // We use very strict language to force a grid layout suitable for programmatic slicing.
  const gridPrompt = state.gridType === '2x2' 
    ? "STRICT FORMAT REQUIREMENT: Generate a single image containing a precise 2x2 grid (2 rows, 2 columns). The image MUST contain exactly 4 distinct, equal-sized panels. The layout must be a perfect matrix." 
    : "STRICT FORMAT REQUIREMENT: Generate a single image containing a precise 3x3 grid (3 rows, 3 columns). The image MUST contain exactly 9 distinct, equal-sized panels. The layout must be a perfect matrix.";
  
  const stylePrompt = "VISUAL STYLE: Cinematic storyboard. Do not create a collage, do not create a montage, do not vary panel sizes. No text overlays, no gutters, no borders between panels. The panels should be seamlessly adjacent.";
  
  const contentPrompt = `Story Prompt: ${state.prompt}. \n\n${gridPrompt} ${stylePrompt} \nEnsure consistent character design across all panels.`;

  // 4. Prepare Parts (Images + Text)
  const parts: any[] = [];

  // Add reference images
  state.referenceImages.forEach((ref) => {
    // The ref.mimeType is likely just "image/png" (from file.type), so we use it directly.
    // If it's missing for some reason, we try to extract it from the data URL.
    const mimeType = ref.mimeType || extractMimeTypeFromDataUrl(ref.data);

    parts.push({
      inlineData: {
        data: extractBase64Data(ref.data),
        mimeType: mimeType,
      },
    });
    // Add a text hint for what this image is
    parts.push({
      text: `Reference (${ref.category}): Use this visual style/character for the storyboard.`,
    });
  });

  // Add main prompt
  parts.push({ text: contentPrompt });

  // 5. Call API
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: parts,
      },
      config: {
        imageConfig: {
          aspectRatio: state.aspectRatio,
          imageSize: state.resolution,
        },
      },
    });

    // 6. Extract Image
    if (response.candidates && response.candidates[0].content.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image generated.");
    
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate storyboard.");
  }
};

export const analyzeImageForPrompt = async (base64Data: string, mimeType: string): Promise<string> => {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await window.aistudio.openSelectKey();
      // Retry logic handled by UI ideally, but we throw to stop here
      throw new Error("API Key selection required.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: extractBase64Data(base64Data),
                        mimeType: mimeType
                    }
                },
                {
                    text: "Analyze this image and provide a concise visual description suitable for a movie storyboard prompt. Focus on lighting, composition, and character features."
                }
            ]
        }
    });

    return response.text || "";
}