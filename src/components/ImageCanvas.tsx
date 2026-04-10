import React, { useRef, useEffect, useState } from 'react';
import { useImageStore } from '../store/useImageStore';

interface ImageCanvasProps {
  width: number;
  height: number;
}

export const ImageCanvas: React.FC<ImageCanvasProps> = ({ width, height }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { baseImage, layers, previewMode, selectLayer } = useImageStore();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (baseImage) {
      const img = new Image();
      img.onload = () => {
        
        // Calculate initial scale to fit canvas
        const scaleX = width / img.width;
        const scaleY = height / img.height;
        const fitScale = Math.min(scaleX, scaleY, 1);
        setScale(fitScale);
        
        // Center image
        const displayedWidth = img.width * fitScale;
        const displayedHeight = img.height * fitScale;
        setOffset({
          x: (width - displayedWidth) / 2,
          y: (height - displayedHeight) / 2,
        });
      };
      img.src = previewMode === 'low' ? (useImageStore.getState().baseImageLowRes || baseImage) : baseImage;
    }
  }, [baseImage, previewMode, width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !baseImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, height);

    // Load and draw base image
    const baseImg = new Image();
    baseImg.onload = () => {
      const scaledWidth = baseImg.width * scale;
      const scaledHeight = baseImg.height * scale;
      
      ctx.drawImage(baseImg, offset.x, offset.y, scaledWidth, scaledHeight);

      // Draw layers
      layers.filter(l => l.isVisible).forEach((layer) => {
        const layerImg = new Image();
        layerImg.onload = () => {
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.globalCompositeOperation = getBlendMode(layer.blendMode);
          
          const layerScale = scale * layer.scale;
          const layerWidth = layerImg.width * layerScale;
          const layerHeight = layerImg.height * layerScale;
          const layerX = offset.x + layer.position.x * scale;
          const layerY = offset.y + layer.position.y * scale;
          
          const centerX = layerX + layerWidth / 2;
          const centerY = layerY + layerHeight / 2;
          
          ctx.translate(centerX, centerY);
          ctx.rotate((layer.rotation * Math.PI) / 180);
          ctx.drawImage(layerImg, -layerWidth / 2, -layerHeight / 2, layerWidth, layerHeight);
          
          ctx.restore();

          // Draw selection outline if selected
          if (layer.isSelected) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.strokeRect(layerX - 2, layerY - 2, layerWidth + 4, layerHeight + 4);
            
            // Draw transform handles
            ctx.fillStyle = '#3b82f6';
            const handleSize = 8;
            ctx.fillRect(layerX - handleSize/2, layerY - handleSize/2, handleSize, handleSize);
            ctx.fillRect(layerX + layerWidth - handleSize/2, layerY + layerHeight - handleSize/2, handleSize, handleSize);
            ctx.fillRect(layerX + layerWidth - handleSize/2, layerY - handleSize/2, handleSize, handleSize);
            ctx.fillRect(layerX - handleSize/2, layerY + layerHeight - handleSize/2, handleSize, handleSize);
          }
        };
        layerImg.src = layer.imageData;
      });
    };
    baseImg.src = previewMode === 'low' ? (useImageStore.getState().baseImageLowRes || baseImage) : baseImage;
  }, [baseImage, layers, previewMode, scale, offset, width, height]);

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

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check if clicked on a visible layer (reverse order for z-index)
    const visibleLayers = layers.filter(l => l.isVisible).reverse();
    let clickedLayer = null;

    for (const layer of visibleLayers) {
      const layerImg = new Image();
      layerImg.src = layer.imageData;
      
      const layerWidth = layerImg.width * scale * layer.scale;
      const layerHeight = layerImg.height * scale * layer.scale;
      const layerX = offset.x + layer.position.x * scale;
      const layerY = offset.y + layer.position.y * scale;

      if (x >= layerX && x <= layerX + layerWidth && y >= layerY && y <= layerY + layerHeight) {
        clickedLayer = layer;
        break;
      }
    }

    if (clickedLayer) {
      selectLayer(clickedLayer.id);
    } else {
      selectLayer(null);
    }
  };

  if (!baseImage) {
    return (
      <div 
        ref={containerRef}
        className="flex items-center justify-center bg-[#1a1a2e] rounded-lg border-2 border-dashed border-gray-600"
        style={{ width, height }}
      >
        <div className="text-center text-gray-400">
          <svg className="mx-auto h-16 w-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-lg font-medium">No image loaded</p>
          <p className="text-sm mt-1">Upload an image to start editing</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="relative bg-[#1a1a2e] rounded-lg overflow-hidden"
      style={{ width, height }}
    >
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={handleCanvasClick}
        className="cursor-crosshair"
      />
      
      {previewMode === 'low' && (
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          Preview Mode (Low Quality)
        </div>
      )}

      {layers.length > 0 && (
        <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          {layers.filter(l => l.isVisible).length} visible layers
        </div>
      )}
    </div>
  );
};