// API Integration for Replicate, Fal.ai, and other AI services

export interface SegmentAnythingResponse {
  masks: string[];
  labels: string[];
  scores: number[];
}

export interface StableDiffusionParams {
  prompt: string;
  negative_prompt?: string;
  mask: string;
  image: string;
  num_inference_steps?: number;
  guidance_scale?: number;
  strength?: number;
  seed?: number;
}

export interface FaceSwapParams {
  source_image: string;
  target_image: string;
  similarity?: number;
  restore_faces?: boolean;
}

export interface FaceRestoreParams {
  image: string;
  face_upsample_scale?: number;
  fidelity?: number;
}

export interface HologramParams {
  image: string;
  overlay: string;
  depth_map?: string;
  intensity?: number;
  blend_mode?: 'screen' | 'additive' | 'overlay';
}

// Replicate API Integration
class ReplicateService {
  private apiKey: string;
  private baseUrl = 'https://api.replicate.com/v1';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Replicate API error');
    }

    return response.json();
  }

  async runPrediction(model: string, input: any) {
    // Create prediction
    const prediction = await this.request('/predictions', {
      method: 'POST',
      body: JSON.stringify({
        version: model,
        input,
      }),
    });

    // Poll for result
    let result = prediction;
    while (result.status === 'starting' || result.status === 'processing') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      result = await this.request(`/predictions/${prediction.id}`);
    }

    if (result.status === 'failed') {
      throw new Error(result.error || 'Prediction failed');
    }

    return result.output;
  }

  async segmentAnything(image: string, pointCoords?: number[][], pointLabels?: number[]): Promise<SegmentAnythingResponse> {
    return this.runPrediction(
      'meta/sam-2-clip-h96-large',
      {
        image,
        point_coords: pointCoords,
        point_labels: pointLabels,
      }
    );
  }

  async stableDiffusionInpainting(params: StableDiffusionParams): Promise<string> {
    const output = await this.runPrediction(
      'stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b',
      params
    );
    return Array.isArray(output) ? output[0] : output;
  }

  async faceSwap(params: FaceSwapParams): Promise<string> {
    const output = await this.runPrediction(
      'lucataco/insightface:de1f19b47f6a47d3ac88c37628c0f11af379b464a4b927d7f604be6a9083720a',
      {
        source_image: params.source_image,
        target_image: params.target_image,
        face_swap: 'similarity',
      }
    );
    return Array.isArray(output) ? output[0] : output;
  }

  async faceRestore(params: FaceRestoreParams): Promise<string> {
    const output = await this.runPrediction(
      'matt colored/codeformer:7de2ea2621569e58af37897003d29b4f444346d4d8521e3cce7c2d88b08e0c40',
      {
        input_image: params.image,
        face_upsample_scale: params.face_upsample_scale || 2,
        fidelity: params.fidelity || 0.9,
      }
    );
    return output;
  }
}

// Fal.ai API Integration
class FalService {
  private apiKey: string;
  private baseUrl = 'https://queue.fal.run';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Key ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Fal.ai API error');
    }

    return response.json();
  }

  async submitQueue(model: string, input: any) {
    const response = await this.request(`/${model}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });

    return response.request_id;
  }

  async getQueueStatus(requestId: string) {
    return this.request(`/status/${requestId}`);
  }

  async getResult(requestId: string) {
    return this.request(`/results/${requestId}`);
  }

  async runModel(model: string, input: any, onProgress?: (progress: number) => void): Promise<any> {
    const requestId = await this.submitQueue(model, input);

    // Poll for status
    while (true) {
      const status = await this.getQueueStatus(requestId);
      
      if (status.status === 'COMPLETED') {
        return await this.getResult(requestId);
      } else if (status.status === 'FAILED') {
        throw new Error(status.error || 'Processing failed');
      } else if (status.status === 'IN_PROGRESS' || status.status === 'IN_QUEUE') {
        if (onProgress && status.logs) {
          onProgress(status.progress || 0);
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  async segmentAnything(image: string): Promise<SegmentAnythingResponse> {
    return this.runModel(
      'fal-ai/segment-anything-2',
      { image_url: image }
    );
  }

  async stableDiffusionInpainting(params: StableDiffusionParams): Promise<string> {
    const result = await this.runModel(
      'fal-ai/stable-diffusion-xl-turbo-inpainting',
      params
    );
    return result.images[0].url;
  }

  async faceSwap(params: FaceSwapParams): Promise<string> {
    const result = await this.runModel(
      'fal-ai/face-swap',
      {
        source_image_url: params.source_image,
        target_image_url: params.target_image,
      }
    );
    return result.image.url;
  }

  async faceRestore(params: FaceRestoreParams): Promise<string> {
    const result = await this.runModel(
      'fal-ai/codeformer',
      {
        image_url: params.image,
        upscale_factor: params.face_upsample_scale || 2,
        fidelity: params.fidelity || 0.9,
      }
    );
    return result.image.url;
  }

  async applyHologram(params: HologramParams): Promise<string> {
    const result = await this.runModel(
      'fal-ai/imageUtils/hologram-effect',
      {
        base_image_url: params.image,
        overlay_image_url: params.overlay,
        intensity: params.intensity || 0.7,
        blend_mode: params.blend_mode || 'additive',
      }
    );
    return result.image.url;
  }
}

// Unified AI Service Interface
export class AIService {
  private replicate?: ReplicateService;
  private fal?: FalService;
  private provider: 'replicate' | 'fal';

  constructor(config: {
    provider?: 'replicate' | 'fal';
    replicateApiKey?: string;
    falApiKey?: string;
  }) {
    this.provider = config.provider || 'replicate';

    if (config.replicateApiKey) {
      this.replicate = new ReplicateService(config.replicateApiKey);
    }

    if (config.falApiKey) {
      this.fal = new FalService(config.falApiKey);
    }
  }

  private getService() {
    if (this.provider === 'replicate') {
      if (!this.replicate) throw new Error('Replicate API key not configured');
      return this.replicate;
    } else {
      if (!this.fal) throw new Error('Fal.ai API key not configured');
      return this.fal;
    }
  }

  async segmentObject(image: string, coordinates?: number[][], labels?: number[]): Promise<SegmentAnythingResponse> {
    const service = this.getService();
    return service.segmentAnything(image, coordinates, labels);
  }

  async inpaintWithReplacement(params: StableDiffusionParams): Promise<string> {
    const service = this.getService();
    return service.stableDiffusionInpainting(params);
  }

  async swapFace(params: FaceSwapParams): Promise<string> {
    const service = this.getService();
    return service.faceSwap(params);
  }

  async restoreFace(params: FaceRestoreParams): Promise<string> {
    const service = this.getService();
    return service.faceRestore(params);
  }

  async applyHologram(params: HologramParams): Promise<string> {
    if (this.provider !== 'fal') {
      throw new Error('Hologram effect is only available on Fal.ai');
    }
    return this.fal!.applyHologram(params);
  }

  async runFullFaceSwap(
    sourceImage: string,
    targetImage: string,
    onProgress?: (progress: number) => void
  ): Promise<{ swapped: string; restored: string }> {
    onProgress?.(10);
    const swapped = await this.swapFace({
      source_image: sourceImage,
      target_image: targetImage,
      similarity: 1.0,
      restore_faces: false,
    });

    onProgress?.(70);
    const restored = await this.restoreFace({
      image: swapped,
      face_upsample_scale: 4,
      fidelity: 0.95,
    });

    onProgress?.(100);
    return { swapped, restored };
  }
}

// Create singleton instance
let aiService: AIService | null = null;

export const initializeAIService = (config: {
  provider?: 'replicate' | 'fal';
  replicateApiKey?: string;
  falApiKey?: string;
}) => {
  aiService = new AIService(config);
  return aiService;
};

export const getAIService = () => {
  if (!aiService) {
    throw new Error('AIService not initialized. Call initializeAIService first.');
  }
  return aiService;
};