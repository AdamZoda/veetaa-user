// Image utilities for converting images to/from base64 for database storage

/**
 * Convert a File or Blob to base64 string
 */
export const fileToBase64 = (file: File | Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data:image/...;base64, prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = error => reject(error);
  });
};

/**
 * Convert base64 string to data URL for displaying
 */
export const base64ToDataUrl = (base64: string, mimeType: string = 'image/jpeg'): string => {
  return `data:${mimeType};base64,${base64}`;
};

/**
 * Compress image before converting to base64 to reduce database size
 */
export const compressImage = (file: File, maxWidth: number = 1200, quality: number = 0.8): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Calculate new dimensions
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Could not compress image'));
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

/**
 * Compress a data URL image (useful for already-loaded images)
 */
export const compressDataUrl = (dataUrl: string, maxWidth: number = 1200, quality: number = 0.8): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Return data URL directly
      try {
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = reject;
  });
};

/**
 * Convert and compress image to base64 (recommended for database storage)
 */
export const imageToBase64Compressed = async (file: File): Promise<string> => {
  try {
    // Compress image first to reduce size
    const compressed = await compressImage(file);
    // Convert to base64
    return await fileToBase64(compressed);
  } catch (error) {
    console.error('Error compressing image:', error);
    // Fallback to original file
    return await fileToBase64(file);
  }
};

/**
 * Get estimated size of base64 string in KB
 */
export const getBase64Size = (base64: string): number => {
  // Base64 encoding increases size by ~33%
  // Remove padding characters
  const padding = (base64.match(/=/g) || []).length;
  return ((base64.length * 0.75) - padding) / 1024;
};

/**
 * Validate image size (recommend max 500KB for database storage)
 */
export const validateImageSize = (base64: string, maxSizeKB: number = 500): boolean => {
  const sizeKB = getBase64Size(base64);
  return sizeKB <= maxSizeKB;
};
