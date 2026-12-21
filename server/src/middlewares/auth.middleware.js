import { ApiError } from "../utils/ApiError.js";
import { verifyToken } from "../utils/jwt.js";

export function requireAuth(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return next(new ApiError(401, "Please log in to continue."));
  }

  try {
    const payload = verifyToken(token);
    req.user = {
      userId: payload.userId,
      storeId: payload.storeId,
      role: payload.role,
    };
    return next();
  } catch {
    return next(new ApiError(401, "Session expired. Please log in again."));
  }
}
