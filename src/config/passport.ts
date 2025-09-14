import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { prisma } from "./db";
import { env } from "./env";

passport.use(
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      callbackURL: "/auth/google/callback",
    },
    async (_accessToken, _refreshToken, profile, done) => {
      let user = await prisma.user.findUnique({ where: { email: profile.emails?.[0].value } });
      if (!user) {
        user = await prisma.user.create({
          data: { email: profile.emails?.[0].value!, name: profile.displayName },
        });
      }
      return done(null, user);
    }
  )
);

// passport.use(
//   new GitHubStrategy(
//     {
//       clientID: env.GITHUB_CLIENT_ID,
//       clientSecret: env.GITHUB_CLIENT_SECRET,
//       callbackURL: "/auth/github/callback",
//     },
//     async (_accessToken, _refreshToken, profile, done) => {
//       let user = await prisma.user.findUnique({ where: { email: profile.emails?.[0].value } });
//       if (!user) {
//         user = await prisma.user.create({
//           data: { email: profile.emails?.[0].value!, name: profile.displayName },
//         });
//       }
//       return done(null, user);
//     }
//   )
// );

export default passport;
