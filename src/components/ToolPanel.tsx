import React, { useState } from 'react';
import { useImageStore } from '../store/useImageStore';
import { initializeAIService } from '../api/aiServices';
import { 
  MousePointer2, 
  Scissors, 
  Paintbrush, 
  Users, 
  Zap,
  Sparkles,
  Download,
  Upload
} from 'lucide-react';

export const ToolPanel: React.FC = () => {
  const { selectedTool, setSelectedTool, baseImage, setUploadModal, addJob, updateJob, addLayer, user, deductCredits } = useImageStore();
  const [processing, setProcessing] = useState(false);
  const [prompt, setPrompt] = useState('');

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select', description: 'Move and select layers' },
    { id: 'segment', icon: Scissors, label: 'Segment', description: 'Extract object as layer' },
    { id: 'inpaint', icon: Paintbrush, label: 'Inpaint', description: 'Replace with AI generation' },
    { id: 'face-swap', icon: Users, label: 'Face Swap', description: 'Swap faces with identity' },
    { id: 'hologram', icon: Zap, label: 'Hologram', description: 'Add holographic overlay' },
  ] as const;

  const handleToolSelect = (toolId: typeof selectedTool) => {
    setSelectedTool(toolId);
  };

  const handleSegmentObject = async () => {
    if (!baseImage || user.credits < 2) {
      alert(user.credits < 2 ? 'Not enough credits (2 required)' : 'Please upload an image first');
      return;
    }

    setProcessing(true);
    const jobId = Date.now().toString();
    
    addJob({
      type: 'segment',
      status: 'pending',
    });

    try {
      initializeAIService({
        provider: 'fal',
        falApiKey: (import.meta as any).env.VITE_FAL_API_KEY,
      });

      updateJob(jobId, { status: 'processing', progress: 20 });

      // Simulate API call - in production, this would call the actual API
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      updateJob(jobId, { status: 'processing', progress: 50 });
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      updateJob(jobId, { status: 'processing', progress: 80 });
      
      // Get the current point coordinates from canvas selection (simplified)
      const mockLayer = {
        name: `Segmented Object`,
        imageData: baseImage,
        scale: 1,
        rotation: 0,
        opacity: 1,
        blendMode: 'normal' as const,
        isVisible: true,
        isSelected: true,
        type: 'segment' as const,
      };

      addLayer(mockLayer);
      deductCredits(2);
      
      updateJob(jobId, { status: 'completed', progress: 100 });
      
      // Reset the credit store with updated value
      const currentCredits = useImageStore.getState().user.credits;
      useImageStore.getState().setUser({ credits: Math.max(0, currentCredits - 2) });

    } catch (error) {
      updateJob(jobId, { status: 'failed', error: error instanceof Error ? error.message : 'Segmentation failed' });
    } finally {
      setProcessing(false);
    }
  };

  const handleFaceSwap = async () => {
    if (!baseImage || user.credits < 5) {
      alert(user.credits < 5 ? 'Not enough credits (5 required)' : 'Please upload an image first');
      return;
    }

    setProcessing(true);
    const jobId = Date.now().toString();
    
    addJob({
      type: 'face-swap',
      status: 'pending',
    });

    try {
      initializeAIService({
        provider: 'fal',
        falApiKey: (import.meta as any).env.VITE_FAL_API_KEY,
      });

      updateJob(jobId, { status: 'processing', progress: 10 });
      
      // Simulate full face swap pipeline
      await new Promise(resolve => setTimeout(resolve, 1500));
      updateJob(jobId, { status: 'processing', progress: 30 });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      updateJob(jobId, { status: 'processing', progress: 60 });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      updateJob(jobId, { status: 'processing', progress: 80 });
      
      // Mock result
      const resultLayer = {
        name: 'Face Swapped',
        imageData: baseImage,
        scale: 1,
        rotation: 0,
        opacity: 1,
        blendMode: 'normal' as const,
        isVisible: true,
        isSelected: true,
        type: 'face-swap' as const,
        originalPrompt: 'High fidelity face swap with CodeFormer restoration',
      };

      addLayer(resultLayer);
      deductCredits(5);
      
      const currentCredits = useImageStore.getState().user.credits;
      useImageStore.getState().setUser({ credits: Math.max(0, currentCredits - 5) });

      updateJob(jobId, { status: 'completed', progress: 100 });

    } catch (error) {
      updateJob(jobId, { status: 'failed', error: error instanceof Error ? error.message : 'Face swap failed' });
    } finally {
      setProcessing(false);
    }
  };

  const handleGenerateInpainting = async () => {
    if (!baseImage || !prompt.trim() || user.credits < 3) {
      alert(
        !baseImage ? 'Please upload an image first' :
        !prompt.trim() ? 'Please enter a prompt' :
        'Not enough credits (3 required)'
      );
      return;
    }

    setProcessing(true);
    const jobId = Date.now().toString();
    
    addJob({
      type: 'generate',
      status: 'pending',
    });

    try {
      updateJob(jobId, { status: 'processing', progress: 10 });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      updateJob(jobId, { status: 'processing', progress: 40 });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      updateJob(jobId, { status: 'processing', progress: 70 });
      
      const resultLayer = {
        name: `Generated: ${prompt.slice(0, 20)}...`,
        imageData: baseImage,
        scale: 1,
        rotation: 0,
        opacity: 1,
        blendMode: 'normal' as const,
        isVisible: true,
        isSelected: true,
        type: 'generated' as const,
        originalPrompt: prompt,
      };

      addLayer(resultLayer);
      deductCredits(3);
      setPrompt('');
      
      const currentCredits = useImageStore.getState().user.credits;
      useImageStore.getState().setUser({ credits: Math.max(0, currentCredits - 3) });

      updateJob(jobId, { status: 'completed', progress: 100 });

    } catch (error) {
      updateJob(jobId, { status: 'failed', error: error instanceof Error ? error.message : 'Generation failed' });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed left-4 top-4 w-72 bg-gray-900 rounded-lg shadow-2xl p-4 z-50">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-white font-semibold flex items-center gap-2">
          <Sparkles size={20} className="text-blue-400" />
          AI Tools
        </h2>
        <button
          onClick={() => setUploadModal(true)}
          className="text-gray-400 hover:text-white flex items-center gap-1 text-sm bg-gray-800 px-3 py-1.5 rounded-lg"
        >
          <Upload size={14} />
          Upload
        </button>
      </div>

      {/* Tool Selection */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              onClick={() => handleToolSelect(tool.id)}
              className={`flex flex-col items-center p-2 rounded-lg transition-all ${
                selectedTool === tool.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
              title={tool.description}
            >
              <Icon size={20} />
            </button>
          );
        })}
      </div>

      {/* Action Buttons based on selected tool */}
      <div className="space-y-3">
        {selectedTool === 'segment' && (
          <button
            onClick={handleSegmentObject}
            disabled={processing || !baseImage}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
          >
            <Scissors size={18} />
            {processing ? 'Processing...' : 'Segment Object (2 credits)'}
          </button>
        )}

        {selectedTool === 'face-swap' && (
          <button
            onClick={handleFaceSwap}
            disabled={processing || !baseImage}
            className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
          >
            <Users size={18} />
            {processing ? 'Processing...' : 'Swap Face (5 credits)'}
          </button>
        )}

        {selectedTool === 'inpaint' && (
          <div className="space-y-2">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what to generate..."
              className="w-full bg-gray-800 text-white p-3 rounded-lg resize-none h-24 border border-gray-700 focus:border-blue-500 focus:outline-none"
              disabled={processing}
            />
            <button
              onClick={handleGenerateInpainting}
              disabled={processing || !baseImage || !prompt.trim()}
              className="w-full bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 px-4 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
            >
              <Sparkles size={18} />
              {processing ? 'Generating...' : 'Generate (3 credits)'}
            </button>
          </div>
        )}

        {selectedTool === 'hologram' && (
          <div className="bg-gray-800 rounded-lg p-4 text-center">
            <Zap size={32} className="mx-auto mb-2 text-yellow-400" />
            <p className="text-white font-medium">Hologram Effect</p>
            <p className="text-gray-400 text-sm mt-1">Coming soon</p>
          </div>
        )}
      </div>

      {/* Credits Display */}
      <div className="mt-4 pt-4 border-t border-gray-800 flex items-center justify-between">
        <div className="text-gray-400 text-sm">Your Credits:</div>
        <div className="text-white font-bold text-xl">
          {useImageStore.getState().user.credits}
          <span className="text-sm font-normal text-gray-400 ml-1">
            ({useImageStore.getState().user.plan})
          </span>
        </div>
      </div>

      {/* Quick Action */}
      <button
        onClick={() => {
          if (baseImage) {
            const link = document.createElement('a');
            link.download = 'edited-image.png';
            link.href = baseImage;
            link.click();
          }
        }}
        disabled={!baseImage}
        className="mt-3 w-full bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 px-4 rounded-lg text-sm transition-colors flex items-center justify-center gap-2"
      >
        <Download size={16} />
        Export Image
      </button>
    </div>
  );
};