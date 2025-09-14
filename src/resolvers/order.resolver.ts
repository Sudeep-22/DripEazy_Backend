export const orderResolvers = {
  Query: {
    myOrders: async (_: any, __: any, { req, prisma }: any) => {
      // get user from access token (Authorization header)
      const auth = req.headers.authorization || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
      if (!token) throw new Error("Not authenticated");
      const payload: any = await (await import("../utils/jwt")).verifyAccessToken(token);
      if (!payload?.userId) throw new Error("Not authenticated");
      return prisma.order.findMany({ where: { userId: payload.userId }});
    }
  },

  Mutation: {
    createOrder: async (_: any, { total, status }: any, { req, prisma }: any) => {
      const auth = req.headers.authorization || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
      if (!token) throw new Error("Not authenticated");
      const payload: any = await (await import("../utils/jwt")).verifyAccessToken(token);
      if (!payload?.userId) throw new Error("Not authenticated");
      return prisma.order.create({ data: { userId: payload.userId, total: Number(total), status: status || "PENDING" }});
    }
  }
};
