import { handleAgentChatRequest } from '../../server/handlers.ts';
import { createVercelHandler } from '../../server/vercelAdapter.ts';

export default createVercelHandler('POST', handleAgentChatRequest);
