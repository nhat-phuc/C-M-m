import { connection, NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createToken } from "@/lib/auth";


function redirectError(request: NextRequest, code: string) {
  const response = NextResponse.redirect(new URL(`/?google_error=${code}`, request.url));
  response.cookies.delete("co_mem_google_state");
  return response;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const secret = process.env.JWT_SECRET;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!secret || secret.length < 32 || !clientId || !clientSecret || !redirectUri) {
      return redirectError(request, "config");
    }

    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const savedState = request.cookies.get("co_mem_google_state")?.value;

    if (!code || !state || !savedState || state !== savedState) {
      return redirectError(request, "state");
    }

    const { payload } = await jwtVerify(
      state,
      new TextEncoder().encode(secret)
    );

    if (payload.purpose !== "google-oauth") {
      return redirectError(request, "state");
    }

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      return redirectError(request, "token");
    }

    const profileResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        cache: "no-store",
      }
    );

    const profile = await profileResponse.json();

    if (
      !profileResponse.ok ||
      !profile.sub ||
      !profile.email ||
      profile.email_verified !== true
    ) {
      return redirectError(request, "profile");
    }

    const email = String(profile.email).trim().toLowerCase();
    const fullName = String(profile.name || email.split("@")[0]).slice(0, 100);
    const avatarUrl =
      typeof profile.picture === "string" &&
      profile.picture.startsWith("https://")
        ? profile.picture
        : null;

    const now = new Date();
    const vietnamDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const user = await prisma.$transaction(async (tx) => {
      let account = await tx.user.findUnique({ where: { email } });
      let isNewUser = false;

      if (account && account.status !== "ACTIVE") {
        throw new Error("ACCOUNT_DISABLED");
      }

      if (!account) {
        isNewUser = true;
        const passwordHash = await bcrypt.hash(
          randomBytes(32).toString("hex"),
          12
        );

        account = await tx.user.create({
          data: {
            userCode: `COMEM${randomBytes(5).toString("hex").toUpperCase()}`,
            email,
            passwordHash,
            fullName,
            avatarUrl,
            emailVerifiedAt: now,
            lastLoginAt: now,
            waterBalance: 10,
            totalWaterEarned: 10,
          },
        });

        await tx.walletTransaction.create({
          data: {
            userId: account.id,
            type: "REGISTER_BONUS",
            amount: 10,
            balanceAfter: 10,
            idempotencyKey: `register:${account.id}`,
            description: "Thưởng 10 giọt nước khi đăng ký bằng Google",
          },
        });
      } else {
        account = await tx.user.update({
          where: { id: account.id },
          data: {
            ...(avatarUrl ? { avatarUrl } : {}),
            emailVerifiedAt: account.emailVerifiedAt || now,
            lastLoginAt: now,
          },
        });
      }

      if (!isNewUser) {
        const bonusKey = `login:${account.id}:${vietnamDate}`;
        const existingBonus = await tx.walletTransaction.findUnique({
          where: { idempotencyKey: bonusKey },
        });

        if (!existingBonus) {
          const balance = await tx.user.update({
            where: { id: account.id },
            data: {
              waterBalance: { increment: 10 },
              totalWaterEarned: { increment: 10 },
            },
            select: { waterBalance: true },
          });

          await tx.walletTransaction.create({
            data: {
              userId: account.id,
              type: "LOGIN_BONUS",
              amount: 10,
              balanceAfter: balance.waterBalance,
              idempotencyKey: bonusKey,
              description: "Thưởng đăng nhập bằng Google",
            },
          });
        }
      }

      return tx.user.findUniqueOrThrow({
        where: { id: account.id },
        select: {
          id: true,
          userCode: true,
          fullName: true,
          email: true,
          role: true,
          waterBalance: true,
        },
      });
    });

    const jwt = await createToken(user.id, user.role);
    const response = NextResponse.redirect(new URL("/?google=success", request.url));

    response.cookies.set("co_mem_token", jwt, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    response.cookies.delete("co_mem_google_state");

    return response;
  } catch (error) {
    console.error("GOOGLE_AUTH_ERROR:", error);
    if (error instanceof Error && error.message === "ACCOUNT_DISABLED") {
      return redirectError(request, "disabled");
    }
    return redirectError(request, "failed");
  }
}
