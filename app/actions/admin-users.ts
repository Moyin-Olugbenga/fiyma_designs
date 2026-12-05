"use server";

import { prisma } from "@/app/lib/prisma";
import { getCurrentUser } from "@/app/api/services/auth/guards";
import { hashPassword } from "@/app/api/services/auth/authService";
import { UserRole, AccountStatus } from "@/app/generated/prisma/enums";
import { z } from "zod";

export interface SanitizedAdminUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUsersFilterOptions {
  search?: string;
  role?: string;
  status?: string;
}

export type AdminCreatableRole =
  | typeof UserRole.ADMIN
  | typeof UserRole.SUPER_ADMIN
  | typeof UserRole.STAFF;

const createAdminSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().email("Invalid email address").transform((v) => v.toLowerCase().trim()),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum([UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.STAFF]),
  status: z.enum([AccountStatus.ACTIVE, AccountStatus.SUSPENDED]).default(AccountStatus.ACTIVE),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;

/**
 * Fetch directory of administrative and platform accounts.
 * Accessible to ADMIN and SUPER_ADMIN; returns current user's elevated permission status.
 */
export async function getAdminUsersAction(
  options: AdminUsersFilterOptions = {}
): Promise<{
  success: boolean;
  users?: SanitizedAdminUser[];
  isSuperAdmin?: boolean;
  currentUserId?: string;
  error?: string;
}> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || (currentUser.role !== UserRole.ADMIN && currentUser.role !== UserRole.SUPER_ADMIN)) {
      return {
        success: false,
        error: "Unauthorized: Administrative access is required to view the user directory.",
      };
    }

    const { search, role, status } = options;

    const whereClause: any = {};

    if (role && role !== "ALL") {
      whereClause.role = role as UserRole;
    } else {
      // By default, focus on administrative and operations accounts
      whereClause.role = {
        in: [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.STAFF],
      };
    }

    if (status && status !== "ALL") {
      whereClause.status = status as AccountStatus;
    }

    if (search && search.trim() !== "") {
      const q = search.trim();
      whereClause.OR = [
        { email: { contains: q, mode: "insensitive" } },
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
      ];
    }

    const rawUsers = await prisma.user.findMany({
      where: whereClause,
      orderBy: [{ role: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const users: SanitizedAdminUser[] = rawUsers.map((u) => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }));

    return {
      success: true,
      users,
      isSuperAdmin: currentUser.role === UserRole.SUPER_ADMIN,
      currentUserId: currentUser.id,
    };
  } catch (error) {
    console.error("getAdminUsersAction error:", error);
    return {
      success: false,
      error: "Failed to load user directory. Please try again.",
    };
  }
}

/**
 * Server Action to create a new administrative or staff account.
 * Restricted strictly to SUPER_ADMIN roles.
 */
export async function createAdminAccountAction(
  rawInput: CreateAdminInput
): Promise<{
  success: boolean;
  user?: SanitizedAdminUser;
  error?: string;
}> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== UserRole.SUPER_ADMIN) {
      return {
        success: false,
        error: "Forbidden: Only SUPER_ADMIN accounts possess authorization to provision new administrators.",
      };
    }

    const parsed = createAdminSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Validation failed on user input.",
      };
    }

    const { email, firstName, lastName, phone, password, role, status } = parsed.data;

    // Check email uniqueness
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      return {
        success: false,
        error: `An account with the email "${email}" already exists.`,
      };
    }

    const passwordHash = await hashPassword(password);

    const newUser = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
        phone: phone || null,
        passwordHash,
        role,
        status,
        emailVerifiedAt: new Date(),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Record audit log entry
    try {
      await prisma.auditLog.create({
        data: {
          actorId: currentUser.id,
          action: "CREATE_ADMIN_ACCOUNT",
          entityType: "User",
          entityId: newUser.id,
          changes: {
            email: newUser.email,
            role: newUser.role,
            status: newUser.status,
          },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log creation notice:", auditErr);
    }

    return {
      success: true,
      user: {
        ...newUser,
        createdAt: newUser.createdAt.toISOString(),
        updatedAt: newUser.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    console.error("createAdminAccountAction error:", error);
    return {
      success: false,
      error: "An unexpected error occurred while provisioning the admin account.",
    };
  }
}

/**
 * Server Action to assign or modify role permissions (ADMIN vs SUPER_ADMIN vs STAFF).
 * Restricted strictly to SUPER_ADMIN roles.
 */
export async function updateAdminUserRoleAction(data: {
  userId: string;
  newRole: UserRole;
}): Promise<{
  success: boolean;
  user?: SanitizedAdminUser;
  error?: string;
}> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== UserRole.SUPER_ADMIN) {
      return {
        success: false,
        error: "Forbidden: Only SUPER_ADMIN accounts can reassign administrative role permissions.",
      };
    }

    const { userId, newRole } = data;

    if (!userId || !newRole) {
      return { success: false, error: "User ID and new role are required." };
    }

    // Safety guard: prevent Super Admin from accidentally demoting their own account
    if (currentUser.id === userId && newRole !== UserRole.SUPER_ADMIN) {
      return {
        success: false,
        error: "Safety Block: You cannot demote your own Super Admin account.",
      };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return { success: false, error: "The targeted user account does not exist." };
    }

    const oldRole = targetUser.role;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Record audit log
    try {
      await prisma.auditLog.create({
        data: {
          actorId: currentUser.id,
          action: "UPDATE_USER_ROLE",
          entityType: "User",
          entityId: targetUser.id,
          changes: { oldRole, newRole },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log notice:", auditErr);
    }

    return {
      success: true,
      user: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    console.error("updateAdminUserRoleAction error:", error);
    return {
      success: false,
      error: "Failed to update role permissions. Please try again.",
    };
  }
}

/**
 * Server Action to modify account status (ACTIVE vs SUSPENDED).
 * Restricted strictly to SUPER_ADMIN roles.
 */
export async function updateAdminUserStatusAction(data: {
  userId: string;
  newStatus: AccountStatus;
}): Promise<{
  success: boolean;
  user?: SanitizedAdminUser;
  error?: string;
}> {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || currentUser.role !== UserRole.SUPER_ADMIN) {
      return {
        success: false,
        error: "Forbidden: Only SUPER_ADMIN accounts can modify account activity statuses.",
      };
    }

    const { userId, newStatus } = data;

    if (!userId || !newStatus) {
      return { success: false, error: "User ID and new status are required." };
    }

    // Safety guard: prevent Super Admin from suspending themselves
    if (currentUser.id === userId && newStatus === AccountStatus.SUSPENDED) {
      return {
        success: false,
        error: "Safety Block: You cannot suspend your own Super Admin account.",
      };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return { success: false, error: "The targeted user account does not exist." };
    }

    const oldStatus = targetUser.status;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { status: newStatus },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // If user is suspended, invalidate all their active sessions immediately
    if (newStatus === AccountStatus.SUSPENDED) {
      await prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    // Record audit log
    try {
      await prisma.auditLog.create({
        data: {
          actorId: currentUser.id,
          action: "UPDATE_USER_STATUS",
          entityType: "User",
          entityId: targetUser.id,
          changes: { oldStatus, newStatus },
        },
      });
    } catch (auditErr) {
      console.warn("Audit log notice:", auditErr);
    }

    return {
      success: true,
      user: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    console.error("updateAdminUserStatusAction error:", error);
    return {
      success: false,
      error: "Failed to update account status. Please try again.",
    };
  }
}

