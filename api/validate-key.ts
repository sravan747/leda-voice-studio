import {
  handleValidateKeyRequest,
  type ApiRequestLike,
  type ApiResponseLike,
} from "../lib/tts-engine";

export default async function handler(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  await handleValidateKeyRequest(req, res);
}
