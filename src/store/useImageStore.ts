import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Layer {
  id: string;
  name: string;
  imageData: string; // Base64 image data
  maskData?: string; // Segmentation mask
  position: { x: number; y: number };
  scale: number;
  rotation: number;
  opacity: number;
  blendMode: 'normal' | 'screen' | 'multiply' | 'overlay' | 'additive';
  isVisible: boolean;
  isSelected: boolean;
  type: 'segment' | 'hologram' | 'face-swap' | 'generated';
  originalPrompt?: string;
}

export interface ProcessingJob {
  id: string;
  type: 'segment' | 'inpaint' | 'face-swap' | 'generate' | 'restore';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  result?: string;
  error?: string;
}

export interface UserState {
  isAuthenticated: boolean;
  credits: number;
  plan: 'free' | 'pro' | 'enterprise';
}

interface ImageStore {
  // Image data
  baseImage: string | null;
  baseImageLowRes: string | null;
  
  // Layers
  layers: Layer[];
  activeLayerId: string | null;
  
  // Processing
  jobs: ProcessingJob[];
  
  // User state
  user: UserState;
  
  // UI state
  showUploadModal: boolean;
  showLayerPanel: boolean;
  previewMode: 'low' | 'high';
  selectedTool: 'select' | 'segment' | 'inpaint' | 'face-swap' | 'hologram';
  
  // Actions
  setBaseImage: (image: string, lowRes?: string) => void;
  clearBaseImage: () => void;
  
  addLayer: (layer: Omit<Layer, 'id' | 'position'>) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, updates: Partial<Layer>) => void;
  selectLayer: (id: string | null) => void;
  toggleLayerVisibility: (id: string) => void;
  reorderLayers: (fromIndex: number, toIndex: number) => void;
  
  addJob: (job: Omit<ProcessingJob, 'id' | 'progress'>) => void;
  updateJob: (id: string, updates: Partial<ProcessingJob>) => void;
  removeJob: (id: string) => void;
  
  setUser: (user: Partial<UserState>) => void;
  deductCredits: (amount: number) => boolean;
  
  setUploadModal: (show: boolean) => void;
  setLayerPanel: (show: boolean) => void;
  setPreviewMode: (mode: 'low' | 'high') => void;
  setSelectedTool: (tool: 'select' | 'segment' | 'inpaint' | 'face-swap' | 'hologram') => void;
  
  reset: () => void;
}

export const useImageStore = create<ImageStore>()(
  persist(
    (set, get) => {
      const baseState = {
        baseImage: null as string | null,
        baseImageLowRes: null as string | null,
        layers: [] as Layer[],
        activeLayerId: null as string | null,
        jobs: [] as ProcessingJob[],
        user: {
          isAuthenticated: false,
          credits: 10,
          plan: 'free' as const,
        } as UserState,
        showUploadModal: false,
        showLayerPanel: true,
        previewMode: 'low' as const,
        selectedTool: 'select' as const,
      };
      
      return {
        ...baseState,
        
        setBaseImage: (image, lowRes) => set({ 
          baseImage: image, 
          baseImageLowRes: lowRes || image,
          layers: [],
          activeLayerId: null,
        }),
        
        clearBaseImage: () => set({ 
          baseImage: null, 
          baseImageLowRes: null,
          layers: [],
          activeLayerId: null,
        }),
        
        addLayer: (layerData) => set((state) => {
          const newLayer: Layer = {
            ...layerData,
            id: `layer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            position: { x: 0, y: 0 },
            isSelected: true,
          };
          return {
            layers: [...state.layers.map(l => ({ ...l, isSelected: false })), newLayer],
            activeLayerId: newLayer.id,
          };
        }),
        
        removeLayer: (id) => set((state) => ({
          layers: state.layers.filter(l => l.id !== id),
          activeLayerId: state.activeLayerId === id ? null : state.activeLayerId,
        })),
        
        updateLayer: (id, updates) => set((state) => ({
          layers: state.layers.map(l => 
            l.id === id ? { ...l, ...updates } : l
          ),
        })),
        
        selectLayer: (id) => set((state) => ({
          activeLayerId: id,
          layers: state.layers.map(l => ({
            ...l,
            isSelected: l.id === id
          })),
        })),
        
        toggleLayerVisibility: (id) => set((state) => ({
          layers: state.layers.map(l => 
            l.id === id ? { ...l, isVisible: !l.isVisible } : l
          ),
        })),
        
        reorderLayers: (fromIndex, toIndex) => set((state) => {
          const newLayers = [...state.layers];
          const [removed] = newLayers.splice(fromIndex, 1);
          newLayers.splice(toIndex, 0, removed);
          return { layers: newLayers };
        }),
        
        addJob: (jobData) => set((state) => ({
          jobs: [...state.jobs, {
            ...jobData,
            id: `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            progress: 0,
          }],
        })),
        
        updateJob: (id, updates) => set((state) => ({
          jobs: state.jobs.map(j => 
            j.id === id ? { ...j, ...updates } : j
          ),
        })),
        
        removeJob: (id) => set((state) => ({
          jobs: state.jobs.filter(j => j.id !== id),
        })),
        
        setUser: (userUpdates) => set((state) => ({
          user: { ...state.user, ...userUpdates } as UserState,
        })),
        
        deductCredits: (amount) => {
          const state = get();
          if (state.user.credits < amount) return false;
          set((s) => ({ 
            user: { ...s.user, credits: s.user.credits - amount } as UserState 
          }));
          return true;
        },
        
        setUploadModal: (show) => set({ showUploadModal: show }),
        setLayerPanel: (show) => set({ showLayerPanel: show }),
        setPreviewMode: (mode) => set({ previewMode: mode }),
        setSelectedTool: (tool) => set({ selectedTool: tool }),
        
        reset: () => set(baseState),
      };
    },
    {
      name: 'image-store',
      partialize: (state) => ({ 
        user: state.user,
      }),
    }
  )
);