import { gql } from "graphql-tag";
import fs from "fs";
import path from "path";

const schemas = [
  "user.graphql",
  "product.graphql",
  "order.graphql"
].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8"));

export const typeDefs = gql`
  type Query
  type Mutation

  ${schemas.join("\n")}
`;
