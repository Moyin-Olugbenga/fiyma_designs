"use server";

import { loginSchema, LoginInput } from "@/app/lib/validations/auth";
import { prisma } from "@/app/lib/prisma";
import {
  verifyPassword,
  createSession,
  invalidateSession,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_DAYS,
} from "@/app/api/services/auth/authService";
import { cookies } from "next/headers";
import { AccountStatus, UserRole } from "@/app/generated/prisma/enums";

export interface LoginActionResult {
  success: boolean;
  error?: string;
  redirectTo?: string;
  user?: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: UserRole;
  };
}

/**
 * Server Action for authenticating users.
 * Redirects ADMIN and SUPER_ADMIN users to /admin/dashboard,
 * and CUSTOMER users to the store home page or safe callback URL.
 */
export async function loginAction(
  input: LoginInput,
  callbackUrl?: string | null
): Promise<LoginActionResult> {
  try {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Invalid email or password format",
      };
    }

    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Constant-time style generic error response to prevent user enumeration
    if (!user || !user.passwordHash) {
      return {
        success: false,
        error: "Invalid email or password.",
      };
    }

    if (user.status === AccountStatus.SUSPENDED) {
      return {
        success: false,
        error: "This account has been suspended. Please contact concierge support.",
      };
    }

    const isValid = await verifyPassword(user.passwordHash, password);
    if (!isValid) {
      return {
        success: false,
        error: "Invalid email or password.",
      };
    }

    // Create session in database
    const token = await createSession(user.id);
    const cookieStore = await cookies();

    // Set authoritative session cookie
    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
      path: "/",
    });

    // Set role cookie for edge middleware inspection
    cookieStore.set({
      name: "fiyma_role",
      value: user.role,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
      path: "/",
    });

    // Role-based destination routing (guard against open redirects)
    const isSafeRelativePath =
      typeof callbackUrl === "string" &&
      callbackUrl.startsWith("/") &&
      !callbackUrl.startsWith("//");

    let redirectTo = "/";
    if (
      user.role === UserRole.ADMIN ||
      user.role === UserRole.SUPER_ADMIN ||
      user.role === UserRole.STAFF
    ) {
      redirectTo = "/admin/dashboard";
    } else if (isSafeRelativePath && !callbackUrl.startsWith("/admin")) {
      redirectTo = callbackUrl;
    }

    return {
      success: true,
      redirectTo,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  } catch (error) {
    console.error("Login action error:", error);
    return {
      success: false,
      error: "An unexpected error occurred during sign in. Please try again.",
    };
  }
}

/**
 * Server Action for signing out and clearing cookies.
 */
export async function logoutAction(): Promise<{ success: boolean }> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      await invalidateSession(token);
    }

    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: "",
      httpOnly: true,
      expires: new Date(0),
      path: "/",
    });

    cookieStore.set({
      name: "fiyma_role",
      value: "",
      httpOnly: true,
      expires: new Date(0),
      path: "/",
    });

    return { success: true };
  } catch (error) {
    console.error("Logout action error:", error);
    return { success: false };
  }
}

