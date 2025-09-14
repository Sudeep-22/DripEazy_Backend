import express from "express";
import { ApolloServer } from "@apollo/server";
// import { expressMiddleware } from "@apollo/server/express";
import { expressMiddleware } from "@as-integrations/express5";
import cors from "cors";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import passport from "passport";
import dotenv from "dotenv";

import { typeDefs } from "./schema";
import { resolvers } from "./resolvers";
import { prisma } from "./config/db";
import { redis } from "./config/redis";
import authRoutes from "./routes/auth.routes";
import "./config/passport"; // initialize passport strategies
import { authChecker } from "./middleware/authChecker";
import { errorHandler } from "./middleware/errorHandler";

dotenv.config();

const app = express();
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(passport.initialize());
app.use(authChecker);

// mount auth routes
app.use("/auth", authRoutes);

async function start() {
  const server = new ApolloServer({ typeDefs, resolvers });
  await server.start();

  app.use(
    "/graphql",
    expressMiddleware(server, {
      context: async ({ req, res }) => ({ req, res, prisma, redis })
    })
  );

  app.use(errorHandler);

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
  });
}

start().catch((e) => {
  console.error("Failed to start server", e);
  process.exit(1);
});
