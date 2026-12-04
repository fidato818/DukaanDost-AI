import { handleHealthCheck } from '../server/handlers.ts';
import { createVercelHandler } from '../server/vercelAdapter.ts';

export default createVercelHandler('GET', () => handleHealthCheck());
