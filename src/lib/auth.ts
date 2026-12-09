import { SignJWT, jwtVerify } from "jose";

const secret = process.env.JWT_SECRET;

function getSecret() {
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET phải có ít nhất 32 ký tự trong file .env");
  }

  return new TextEncoder().encode(secret);
}

export async function createToken(userId: string, role: string) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}
