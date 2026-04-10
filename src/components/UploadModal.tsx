import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useImageStore } from '../store/useImageStore';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import { validateImageFile, fileToBase64, resizeImage, createThumbnail } from '../utils/imageProcessing';

export const UploadModal: React.FC = () => {
  const { showUploadModal, setUploadModal, setBaseImage } = useImageStore();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      
      // Create low-res preview
      const lowRes = await createThumbnail(base64, 1024);
      
      setBaseImage(base64, lowRes);
      setUploadModal(false);
    } catch (error) {
      console.error('Error processing image:', error);
      alert('Failed to process image. Please try again.');
    }
  }, [setBaseImage, setUploadModal]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp'],
      'image/gif': ['.gif'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  if (!showUploadModal) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl border border-gray-800">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <ImageIcon size={28} className="text-blue-400" />
              Upload Image
            </h2>
            <p className="text-gray-400 mt-1">
              Start editing with AI-powered tools
            </p>
          </div>
          <button
            onClick={() => setUploadModal(false)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Drop Zone */}
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer
            ${isDragActive 
              ? 'border-blue-500 bg-blue-500/10' 
              : 'border-gray-600 hover:border-gray-500 hover:bg-gray-800/50'
            }
          `}
        >
          <input {...getInputProps()} />
          
          {isDragActive ? (
            <div>
              <Upload size={48} className="mx-auto mb-4 text-blue-400 animate-bounce" />
              <p className="text-lg font-medium text-white">Drop the image here...</p>
            </div>
          ) : (
            <div>
              <div className="w-20 h-20 mx-auto mb-4 bg-gray-800 rounded-full flex items-center justify-center">
                <Upload size={36} className="text-gray-400" />
              </div>
              <p className="text-lg font-medium text-white mb-2">
                Drag & drop an image here
              </p>
              <p className="text-gray-400 text-sm mb-4">
                or click to browse files
              </p>
              <div className="inline-flex items-center gap-2 bg-gray-800 px-4 py-2 rounded-full text-sm text-gray-300">
                <span className="text-blue-400">Supported:</span> JPG, PNG, WebP, GIF
              </div>
            </div>
          )}
        </div>

        {/* Info Box */}
        <div className="mt-6 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
          <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
            <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            Tips for Best Results
          </h3>
          <ul className="text-gray-400 text-sm space-y-1">
            <li>• Use clear, high-resolution images (minimum 1024px)</li>
            <li>• For face swap, single portraits work best</li>
            <li>• For segmentation, images with distinct objects</li>
            <li>• Maximum file size: 50MB</li>
          </ul>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-6 border-t border-gray-800 flex justify-between items-center">
          <p className="text-gray-500 text-sm">
            Images are processed in the cloud
          </p>
          <button
            onClick={() => setUploadModal(false)}
            className="px-6 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};