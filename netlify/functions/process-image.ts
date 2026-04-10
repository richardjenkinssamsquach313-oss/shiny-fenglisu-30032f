import { Handler } from '@netlify/functions';
import { getAIService } from '../../src/api/aiServices';

export const handler: Handler = async (req) => {
  // Only allow POST requests
  if (req.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const { action, params } = JSON.parse(req.body || '{}');
    
    // Initialize AI service from environment variables
    const aiService = getAIService();

    let result;

    switch (action) {
      case 'segment':
        result = await aiService.segmentObject(
          params.image,
          params.coordinates,
          params.labels
        );
        break;

      case 'inpaint':
        result = await aiService.inpaintWithReplacement(params);
        break;

      case 'face-swap':
        result = await aiService.swapFace(params);
        break;

      case 'face-restore':
        result = await aiService.restoreFace(params);
        break;

      case 'full-face-swap':
        result = await aiService.runFullFaceSwap(
          params.sourceImage,
          params.targetImage,
          params.onProgress
        );
        break;

      case 'hologram':
        result = await aiService.applyHologram(params);
        break;

      default:
        return {
          statusCode: 400,
          body: JSON.stringify({ error: 'Invalid action' }),
        };
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true, result }),
    };

  } catch (error) {
    console.error('Processing error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Processing failed' 
      }),
    };
  }
};