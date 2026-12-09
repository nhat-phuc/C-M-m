import { SignJWT, jwtVerify } from "jose";

function getSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  console.log("[JWT CHECK]", { exists: Boolean(secret), length: secret?.length ?? 0 });

  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET chưa được nạp hoặc có ít hơn 32 ký tự.");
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
