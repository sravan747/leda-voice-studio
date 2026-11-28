import {
  handleHealthRequest,
  type ApiRequestLike,
  type ApiResponseLike,
} from "../lib/tts-engine.js";

export default function handler(req: ApiRequestLike, res: ApiResponseLike): void {
  handleHealthRequest(req, res);
}
