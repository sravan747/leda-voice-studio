import {
  handleEnhanceExpressionRequest,
  type ApiRequestLike,
  type ApiResponseLike,
} from "../lib/tts-engine.js";

export default async function handler(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  await handleEnhanceExpressionRequest(req, res);
}
