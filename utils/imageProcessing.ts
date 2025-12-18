import { GridType } from '../types';

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix if present for API usage, but keep it for display usually.
      // Here we return full data URL for display, stripping happens in service.
      resolve(result);
    };
    reader.onerror = (error) => reject(error);
  });
};

export const sliceImage = (base64Image: string, gridType: GridType): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const cols = gridType === '2x2' ? 2 : 3;
      const rows = cols;
      
      const chunkWidth = img.width / cols;
      const chunkHeight = img.height / rows;
      
      const slices: string[] = [];

      // We apply a small safety crop (inset) to avoid edges of the grid showing up
      // if the AI generation wasn't pixel-perfectly aligned.
      const cropMarginPercent = 0.02; // 2% crop from each side
      const safetyMarginX = chunkWidth * cropMarginPercent;
      const safetyMarginY = chunkHeight * cropMarginPercent;
      
      // The destination canvas will be slightly smaller than the full chunk to remove the margin
      const destWidth = chunkWidth - (safetyMarginX * 2);
      const destHeight = chunkHeight - (safetyMarginY * 2);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = destWidth;
          canvas.height = destHeight;
          const ctx = canvas.getContext('2d');
          
          if (!ctx) {
            reject(new Error("Could not get canvas context"));
            return;
          }

          ctx.drawImage(
            img,
            (c * chunkWidth) + safetyMarginX, // source x + margin
            (r * chunkHeight) + safetyMarginY, // source y + margin
            destWidth, // source w (cropped)
            destHeight, // source h (cropped)
            0, // dest x
            0, // dest y
            destWidth, // dest w
            destHeight // dest h
          );
          
          slices.push(canvas.toDataURL('image/png'));
        }
      }
      resolve(slices);
    };
    img.onerror = () => reject(new Error("Failed to load image for slicing"));
    img.src = base64Image;
  });
};