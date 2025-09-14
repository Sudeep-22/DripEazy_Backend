import { prisma } from "../config/db";
import { signAccessToken } from "../utils/jwt";
import { v4 as uuidv4 } from "uuid";
import { setRefreshCookie } from "../utils/cookie";
import bcrypt from "bcrypt";

export const createRefreshTokenForUser = async (userId: number) => {
  const token = uuidv4();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { token, userId, expiresAt }});
  return token;
};

export const handleOAuthUser = async (profile: { email?: string; name?: string; provider?: string; providerId?: string }, res: any) => {
  const email = profile.email!;
  let user = await prisma.user.findUnique({ where: { email }});
  if (!user) {
    user = await prisma.user.create({
      data: { email, name: profile.name || null, provider: profile.provider || "oauth", providerId: profile.providerId || null }
    });
  } else {
    // update provider info optionally
    await prisma.user.update({ where: { id: user.id }, data: { provider: profile.provider || user.provider, providerId: profile.providerId || user.providerId }});
  }

  const accessToken = signAccessToken({ userId: user.id });
  const refreshToken = await createRefreshTokenForUser(user.id);
  setRefreshCookie(res, refreshToken);

  return { accessToken, user };
};

export const registerLocalUser = async (email: string, password: string, name?: string) => {
  const existing = await prisma.user.findUnique({ where: { email }});
  if (existing) throw new Error("User exists");
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { email, password: hash, name, provider: "local" }});
  return user;
};

export const validateLocalCredentials = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email }});
  if (!user || !user.password) return null;
  const ok = await bcrypt.compare(password, user.password);
  return ok ? user : null;
};
