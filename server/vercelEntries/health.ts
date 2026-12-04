import { handleHealthCheck } from '../healthHandler.ts';
import {
  createVercelHandler,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../vercelAdapter.ts';

const run = createVercelHandler('GET', () => handleHealthCheck());

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  return run(req, res);
}
