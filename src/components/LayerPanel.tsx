import React from 'react';
import { useImageStore } from '../store/useImageStore';
import { Eye, EyeOff, Trash2, GripVertical, Layers } from 'lucide-react';

export const LayerPanel: React.FC = () => {
  const { layers, selectLayer, removeLayer, toggleLayerVisibility, showLayerPanel, setLayerPanel } = useImageStore();

  if (!showLayerPanel) {
    return (
      <button
        onClick={() => setLayerPanel(true)}
        className="fixed right-4 top-1/2 -translate-y-1/2 bg-gray-800 hover:bg-gray-700 text-white p-2 rounded-l-lg shadow-lg z-50"
      >
        <Layers size={20} />
      </button>
    );
  }

  return (
    <div className="fixed right-4 top-4 bottom-4 w-80 bg-gray-900 rounded-lg shadow-2xl flex flex-col z-50 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h2 className="text-white font-semibold flex items-center gap-2">
          <Layers size={20} />
          Layers
          <span className="text-sm text-gray-400">({layers.length})</span>
        </h2>
        <button
          onClick={() => setLayerPanel(false)}
          className="text-gray-400 hover:text-white"
        >
          ×
        </button>
      </div>

      {/* Layers List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {layers.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <Layers size={48} className="mx-auto mb-2 opacity-50" />
            <p>No layers yet</p>
            <p className="text-xs mt-1">Use tools to create layers</p>
</div>
         ) : (
           layers.map((layer) => (
            <div
              key={layer.id}
              className={`group flex items-center gap-2 p-2 rounded-lg transition-all ${
                layer.isSelected ? 'bg-blue-600/30 border border-blue-500' : 'bg-gray-800 hover:bg-gray-700'
              } ${!layer.isVisible ? 'opacity-50' : ''}`}
              onClick={() => selectLayer(layer.id)}
            >
              {/* Drag Handle */}
              <button className="text-gray-500 hover:text-white cursor-grab">
                <GripVertical size={16} />
              </button>

              {/* Thumbnail */}
              <div className="w-12 h-12 rounded overflow-hidden bg-gray-700 flex-shrink-0">
                <img
                  src={layer.imageData}
                  alt={layer.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Layer Info */}
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate text-sm">{layer.name}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 capitalize">{layer.type}</span>
                  <span className="text-xs px-1.5 py-0.5 bg-gray-700 rounded">{layer.opacity * 100}%</span>
                </div>
              </div>

              {/* Visibility Toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleLayerVisibility(layer.id);
                }}
                className="text-gray-400 hover:text-white"
              >
                {layer.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>

              {/* Delete Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Delete layer "${layer.name}"?`)) {
                    removeLayer(layer.id);
                  }
                }}
                className="text-gray-400 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer Actions */}
      {layers.length > 0 && (
        <div className="p-4 border-t border-gray-800 space-y-2">
          <button
            onClick={() => layers.forEach(l => toggleLayerVisibility(l.id))}
            className="w-full bg-gray-800 hover:bg-gray-700 text-white py-2 px-4 rounded-lg text-sm transition-colors"
          >
            Toggle All Visibility
          </button>
        </div>
      )}
    </div>
  );
};