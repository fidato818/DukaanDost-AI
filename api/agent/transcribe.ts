import { handleTranscribeRequest } from '../../server/handlers.ts';
import { createVercelHandler } from '../../server/vercelAdapter.ts';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};

export default createVercelHandler('POST', handleTranscribeRequest);
