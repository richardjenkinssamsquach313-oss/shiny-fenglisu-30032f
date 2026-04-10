// Image processing utilities

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const base64ToFile = (base64: string, filename: string): File => {
  const arr = base64.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
};

export const resizeImage = (
  imageBase64: string,
  maxWidth: number,
  maxHeight: number,
  quality: number = 0.8
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);

      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = imageBase64;
  });
};

export const createThumbnail = (imageBase64: string, size: number = 200): Promise<string> => {
  return resizeImage(imageBase64, size, size, 0.7);
};

export const extractImageDimensions = (base64: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = reject;
    img.src = base64;
  });
};

export const cropImageToBase64 = (
  imageBase64: string,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, x, y, width, height, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = imageBase64;
  });
};

export const combineLayers = async (
  baseImage: string,
  layers: Array<{
    imageData: string;
    position: { x: number; y: number };
    scale: number;
    rotation: number;
    opacity: number;
    blendMode: string;
  }>
): Promise<string> => {
  const canvas = document.createElement('canvas');
  const baseImg = await loadImage(baseImage);
  canvas.width = baseImg.width;
  canvas.height = baseImg.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) throw new Error('Could not get canvas context');

  // Draw base image
  ctx.drawImage(baseImg, 0, 0);

  // Draw each layer
  for (const layer of layers) {
    ctx.save();
    
    // Set blend mode
    ctx.globalAlpha = layer.opacity;
    ctx.globalCompositeOperation = getBlendMode(layer.blendMode);
    
    // Apply transformations
    const layerImg = await loadImage(layer.imageData);
    const centerX = layer.position.x + (layerImg.width * layer.scale) / 2;
    const centerY = layer.position.y + (layerImg.height * layer.scale) / 2;
    
    ctx.translate(centerX, centerY);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.scale(layer.scale, layer.scale);
    ctx.drawImage(layerImg, -layerImg.width / 2, -layerImg.height / 2);
    
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
};

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
};

const getBlendMode = (mode: string): GlobalCompositeOperation => {
  const modeMap: Record<string, GlobalCompositeOperation> = {
    normal: 'source-over',
    screen: 'screen',
    multiply: 'multiply',
    overlay: 'overlay',
    additive: 'lighter',
  };
  return modeMap[mode] || 'source-over';
};

export const generateMaskImage = (maskData: number[], width: number, height: number): string => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const imageData = ctx.createImageData(width, height);
  for (let i = 0; i < maskData.length; i++) {
    const value = maskData[i] ? 255 : 0;
    imageData.data[i * 4] = value;
    imageData.data[i * 4 + 1] = value;
    imageData.data[i * 4 + 2] = value;
    imageData.data[i * 4 + 3] = value;
  }
  ctx.putImageData(imageData, 0, 0);

  return canvas.toDataURL('image/png');
};

export const downloadImage = (base64: string, filename: string) => {
  const link = document.createElement('a');
  link.download = filename;
  link.href = base64;
  link.click();
};

export const validateImageFile = (file: File): { valid: boolean; error?: string } => {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const maxSize = 50 * 1024 * 1024; // 50MB

  if (!validTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Please upload JPEG, PNG, WebP, or GIF.' };
  }

  if (file.size > maxSize) {
    return { valid: false, error: 'File too large. Maximum size is 50MB.' };
  }

  return { valid: true };
};

export const compressForUpload = async (
  base64: string,
  targetSizeKB: number = 500
): Promise<string> => {
  let quality = 0.9;
  let result = base64;

  while (quality > 0.1) {
    result = await resizeImage(base64, 2048, 2048, quality);
    const sizeKB = (result.length * 0.75) / 1024;

    if (sizeKB <= targetSizeKB) {
      break;
    }

    quality -= 0.1;
  }

  return result;
};

export const base64ToBlob = (base64: string): Blob => {
  const arr = base64.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
};