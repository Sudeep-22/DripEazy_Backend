import { userResolvers } from "./user.resolver";
import { productResolvers } from "./product.resolver";
import { orderResolvers } from "./order.resolver";

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    ...productResolvers.Query,
    ...orderResolvers.Query
  },
  Mutation: {
    ...userResolvers.Mutation,
    ...productResolvers.Mutation,
    ...orderResolvers.Mutation
  }
};
