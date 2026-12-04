import { handleTranscribeRequest } from '../../server/handlers.ts';
import { createVercelHandler } from '../../server/vercelAdapter.ts';

export default createVercelHandler('POST', handleTranscribeRequest);
