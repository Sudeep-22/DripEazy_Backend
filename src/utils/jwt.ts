import jwt, {SignOptions} from "jsonwebtoken";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || "access-secret";
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || "15m";

export const signAccessToken = (payload: object) => {
    if (!ACCESS_SECRET) throw new Error("ACCESS_SECRET is not defined");

  const options: SignOptions = { expiresIn: Number(ACCESS_EXPIRES) };
  return jwt.sign(payload, ACCESS_SECRET, options);
//   return jwt.sign(payload, ACCESS_SECRET as jwt.Secret, { expiresIn: ACCESS_EXPIRES });
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, ACCESS_SECRET);
};
