import { comparePassword, hashPassword } from "../utils/bcrypt";
import { signAccessToken } from "../utils/jwt";
import { v4 as uuidv4 } from "uuid";
import { setRefreshCookie, clearAuthCookies } from "../utils/cookie";

export const userResolvers = {
  Query: {
    me: async (_: any, __: any, ctx: any) => {
      const { req, prisma } = ctx;
      const authHeader = req.headers.authorization || "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
      if (!token) return null;
      try {
        const payload: any = await (await import("../utils/jwt")).verifyAccessToken(token);
        if (!payload?.userId) return null;
        const user = await prisma.user.findUnique({ where: { id: payload.userId }});
        return user;
      } catch {
        return null;
      }
    }
  },

  Mutation: {
    register: async (_: any, { email, password, name }: any, { prisma, res }: any) => {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) throw new Error("User already exists");
      const hashed = await hashPassword(password);
      const user = await prisma.user.create({ data: { email, password: hashed, name, provider: "local" }});
      const accessToken = signAccessToken({ userId: user.id });
      // create refresh token (opaque UUID) and store
      const refreshToken = uuidv4();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      await prisma.refreshToken.create({ data: { token: refreshToken, userId: user.id, expiresAt }});
      setRefreshCookie(res, refreshToken);
      return { token: accessToken, user };
    },

    login: async (_: any, { email, password }: any, { prisma, res }: any) => {
      const user = await prisma.user.findUnique({ where: { email }});
      if (!user || !user.password) throw new Error("Invalid credentials");
      const ok = await comparePassword(password, user.password);
      if (!ok) throw new Error("Invalid credentials");
      const accessToken = signAccessToken({ userId: user.id });
      const refreshToken = uuidv4();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await prisma.refreshToken.create({ data: { token: refreshToken, userId: user.id, expiresAt }});
      setRefreshCookie(res, refreshToken);
      return { token: accessToken, user };
    },

    refreshToken: async (_: any, __: any, { req, res, prisma }: any) => {
      const token = req.cookies?.refreshToken;
      if (!token) throw new Error("No refresh token");
      const rt = await prisma.refreshToken.findUnique({ where: { token }});
      if (!rt || rt.revoked || rt.expiresAt < new Date()) {
        // clear cookie if invalid
        clearAuthCookies(res);
        throw new Error("Invalid refresh token");
      }
      const user = await prisma.user.findUnique({ where: { id: rt.userId }});
      if (!user) throw new Error("User not found");
      const accessToken = signAccessToken({ userId: user.id });
      // rotate refresh token (optional but recommended)
      const newToken = uuidv4();
      const newExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await prisma.refreshToken.update({ where: { id: rt.id }, data: { revoked: true }});
      await prisma.refreshToken.create({ data: { token: newToken, userId: user.id, expiresAt: newExpires }});
      setRefreshCookie(res, newToken);
      return { token: accessToken, user };
    },

    logout: async (_: any, __: any, { req, res, prisma }: any) => {
      const token = req.cookies?.refreshToken;
      if (token) {
        await prisma.refreshToken.updateMany({ where: { token }, data: { revoked: true }});
      }
      clearAuthCookies(res);
      return true;
    }
  }
};
