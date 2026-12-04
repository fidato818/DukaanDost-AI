import { handleTtsRequest } from '../../handlers.ts';
import {
  createVercelHandler,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../vercelAdapter.ts';

const run = createVercelHandler('POST', handleTtsRequest);

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  return run(req, res);
}
