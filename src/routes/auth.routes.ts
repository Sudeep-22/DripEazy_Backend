import express from "express";
import passport from "passport";
import { handleOAuthUser, createRefreshTokenForUser, registerLocalUser, validateLocalCredentials } from "../services/auth.service";
import { signAccessToken } from "../utils/jwt";
import { setRefreshCookie, clearAuthCookies } from "../utils/cookie";
import { prisma } from "../config/db";

const router = express.Router();

// Local register
router.post("/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const user = await registerLocalUser(email, password, name);
    const accessToken = signAccessToken({ userId: user.id });
    const refreshToken = await createRefreshTokenForUser(user.id);
    setRefreshCookie(res, refreshToken);
    res.json({ token: accessToken, user });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Local login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await validateLocalCredentials(email, password);
    if (!user) return res.status(400).json({ error: "Invalid credentials" });
    const accessToken = signAccessToken({ userId: user.id });
    const refreshToken = await createRefreshTokenForUser(user.id);
    setRefreshCookie(res, refreshToken);
    res.json({ token: accessToken, user });
  } catch (err: any) {
    res.status(500).json({ error: "Server error" });
  }
});

// Refresh access token (reads refresh cookie)
router.post("/refresh", async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) return res.status(401).json({ error: "No refresh token" });
    const rt = await prisma.refreshToken.findUnique({ where: { token }});
    if (!rt || rt.revoked || rt.expiresAt < new Date()) {
      clearAuthCookies(res);
      return res.status(401).json({ error: "Invalid refresh token" });
    }
    const user = await prisma.user.findUnique({ where: { id: rt.userId }});
    if (!user) return res.status(401).json({ error: "User not found" });
    // rotate
    await prisma.refreshToken.update({ where: { id: rt.id }, data: { revoked: true }});
    const newToken = await createRefreshTokenForUser(user.id);
    setRefreshCookie(res, newToken);
    const accessToken = signAccessToken({ userId: user.id });
    return res.json({ token: accessToken, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Logout
router.post("/logout", async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    await prisma.refreshToken.updateMany({ where: { token }, data: { revoked: true }});
  }
  clearAuthCookies(res);
  res.json({ ok: true });
});

// OAuth start - Google
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

// OAuth callback - Google
router.get("/google/callback", passport.authenticate("google", { session: false }), async (req, res) => {
  // passport returns user on req.user
  const user = (req.user as any);
  // create tokens & cookie
  const accessToken = signAccessToken({ userId: user.id });
  const refreshToken = await createRefreshTokenForUser(user.id);
  setRefreshCookie(res, refreshToken);
  // redirect to frontend with no token in URL (frontend should call /auth/me or GraphQL me)
  res.redirect(`${process.env.FRONTEND_URL}/auth/callback`);
});

// GitHub
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));
router.get("/github/callback", passport.authenticate("github", { session: false }), async (req, res) => {
  const user = (req.user as any);
  const accessToken = signAccessToken({ userId: user.id });
  const refreshToken = await createRefreshTokenForUser(user.id);
  setRefreshCookie(res, refreshToken);
  res.redirect(`${process.env.FRONTEND_URL}/auth/callback`);
});

export default router;
