export const productResolvers = {
  Query: {
    products: async (_: any, __: any, { prisma }: any) => prisma.product.findMany(),
    product: async (_: any, { id }: any, { prisma }: any) => prisma.product.findUnique({ where: { id: Number(id) }})
  },
  Mutation: {
    addProduct: async (_: any, { name, price, stock, description, sku }: any, { prisma }: any) =>
      prisma.product.create({ data: { name, price: Number(price), stock: Number(stock), description, sku }})
  }
};
