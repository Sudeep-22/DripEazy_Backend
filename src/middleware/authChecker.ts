import { verifyAccessToken } from "../utils/jwt";

export const authChecker = (req: any, res: any, next: any) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) {
    req.user = null;
    return next();
  }
  try {
    const payload: any = verifyAccessToken(token);
    req.user = { id: payload.userId };
  } catch {
    req.user = null;
  }
  return next();
};
