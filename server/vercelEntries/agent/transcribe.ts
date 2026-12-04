import { handleTranscribeRequest } from '../../handlers.ts';
import {
  createVercelHandler,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../vercelAdapter.ts';

const run = createVercelHandler('POST', handleTranscribeRequest);

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  return run(req, res);
}
