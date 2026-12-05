"use client";

import { useState, useEffect, useTransition } from "react";
import {
  Users,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Search,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  X,
  MoreVertical,
  KeyRound,
  Lock,
} from "lucide-react";
import {
  getAdminUsersAction,
  createAdminAccountAction,
  updateAdminUserRoleAction,
  updateAdminUserStatusAction,
  SanitizedAdminUser,
  AdminCreatableRole,
} from "@/app/actions/admin-users";
import { UserRole, AccountStatus } from "@/app/generated/prisma/enums";

export default function AdminUsersPage() {
  const [isPending, startTransition] = useTransition();

  const [users, setUsers] = useState<SanitizedAdminUser[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Notifications
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedUserForRole, setSelectedUserForRole] = useState<SanitizedAdminUser | null>(null);
  const [selectedUserForStatus, setSelectedUserForStatus] = useState<SanitizedAdminUser | null>(null);

  // Create form state
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AdminCreatableRole>(UserRole.ADMIN);
  const [newStatus, setNewStatus] = useState<AccountStatus>(AccountStatus.ACTIVE);
  const [isCreating, setIsCreating] = useState(false);

  // Fetch users directory
  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const res = await getAdminUsersAction({
        search,
        role: roleFilter,
        status: statusFilter,
      });

      if (res.success && res.users) {
        setUsers(res.users);
        setIsSuperAdmin(Boolean(res.isSuperAdmin));
        if (res.currentUserId) setCurrentUserId(res.currentUserId);
      } else {
        setErrorMessage(res.error || "Failed to load admin user directory.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  // Debounced search trigger
  useEffect(() => {
    const handler = setTimeout(() => {
      loadUsers();
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Handle creation of new administrator
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsCreating(true);

    try {
      const res = await createAdminAccountAction({
        firstName: newFirstName,
        lastName: newLastName,
        email: newEmail,
        phone: newPhone || undefined,
        password: newPassword,
        role: newRole,
        status: newStatus,
      });

      if (!res.success) {
        setErrorMessage(res.error || "Failed to create administrator account.");
        setIsCreating(false);
        return;
      }

      setSuccessMessage(
        `Administrator account for ${newFirstName} ${newLastName} (${res.user?.role}) has been successfully provisioned.`
      );
      setIsCreateModalOpen(false);

      // Reset form fields
      setNewFirstName("");
      setNewLastName("");
      setNewEmail("");
      setNewPhone("");
      setNewPassword("");
      setNewRole(UserRole.ADMIN);
      setNewStatus(AccountStatus.ACTIVE);

      await loadUsers();
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during creation.");
    } finally {
      setIsCreating(false);
    }
  };

  // Handle role modification
  const handleUpdateRole = async (targetRole: UserRole) => {
    if (!selectedUserForRole) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      try {
        const res = await updateAdminUserRoleAction({
          userId: selectedUserForRole.id,
          newRole: targetRole,
        });

        if (!res.success) {
          setErrorMessage(res.error || "Failed to update role permissions.");
          return;
        }

        setSuccessMessage(
          `Permissions for ${selectedUserForRole.firstName || selectedUserForRole.email} updated to ${targetRole}.`
        );
        setSelectedUserForRole(null);
        await loadUsers();
      } catch (err: any) {
        setErrorMessage(err.message || "Role change failed.");
      }
    });
  };

  // Handle status toggle (Activate / Suspend)
  const handleToggleStatus = async (targetStatus: AccountStatus) => {
    if (!selectedUserForStatus) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(async () => {
      try {
        const res = await updateAdminUserStatusAction({
          userId: selectedUserForStatus.id,
          newStatus: targetStatus,
        });

        if (!res.success) {
          setErrorMessage(res.error || "Failed to update account status.");
          return;
        }

        setSuccessMessage(
          `Account for ${selectedUserForStatus.firstName || selectedUserForStatus.email} is now ${targetStatus}.`
        );
        setSelectedUserForStatus(null);
        await loadUsers();
      } catch (err: any) {
        setErrorMessage(err.message || "Status change failed.");
      }
    });
  };

  // Summary counts
  const superAdminCount = users.filter((u) => u.role === UserRole.SUPER_ADMIN).length;
  const adminCount = users.filter((u) => u.role === UserRole.ADMIN).length;
  const staffCount = users.filter((u) => u.role === UserRole.STAFF).length;
  const activeCount = users.filter((u) => u.status === AccountStatus.ACTIVE).length;

  return (
    <div className="space-y-8">
      {/* Header and Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-fiyma-taupe/30">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-serif text-2xl md:text-3xl font-semibold text-fiyma-espresso">
              Staff & User Management
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-fiyma-berry/10 text-fiyma-berry px-2.5 py-0.5 rounded border border-fiyma-berry/20">
              {isSuperAdmin ? "Super Admin Access" : "Admin View"}
            </span>
          </div>
          <p className="text-xs text-fiyma-espresso/70">
            Directory of administrative personnel, role permission assignment, and account security.
          </p>
        </div>

        {isSuperAdmin ? (
          <button
            onClick={() => {
              setErrorMessage(null);
              setIsCreateModalOpen(true);
            }}
            className="bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream text-xs tracking-wider uppercase px-4 py-2.5 transition-all shadow-sm flex items-center gap-2 cursor-pointer w-fit font-medium"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Provision Admin Account
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3 py-2 bg-fiyma-cream border border-fiyma-taupe/40 rounded text-[11px] text-fiyma-espresso/60">
            <Lock className="w-3.5 h-3.5 text-fiyma-berry" />
            <span>Provisioning reserved for Super Admins</span>
          </div>
        )}
      </div>

      {/* Super Admin Privileges Notice for regular Admins */}
      {!isSuperAdmin && (
        <div className="p-3.5 bg-fiyma-cream-light border border-fiyma-taupe/40 text-fiyma-espresso rounded flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-4 h-4 text-fiyma-berry shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-fiyma-espresso">Read-Only Directory Privileges</p>
            <p className="text-fiyma-espresso/70 mt-0.5 leading-relaxed">
              You are signed in as an Administrator. You can review staff and management records, but provisioning new admin accounts, modifying roles (Admin vs Super Admin), and toggling account activity status strictly require <strong>SUPER_ADMIN</strong> clearance.
            </p>
          </div>
        </div>
      )}

      {/* Notifications */}
      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between rounded shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between rounded shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-fiyma-cream-light p-4 rounded border border-fiyma-taupe/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-fiyma-espresso/60">
              Super Admins
            </span>
            <ShieldCheck className="w-4 h-4 text-fiyma-berry" />
          </div>
          <span className="font-serif text-2xl font-bold text-fiyma-espresso">{superAdminCount}</span>
          <p className="text-[10px] text-fiyma-espresso/50 mt-0.5">Full governance clearance</p>
        </div>

        <div className="bg-fiyma-cream-light p-4 rounded border border-fiyma-taupe/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-fiyma-espresso/60">
              Administrators
            </span>
            <UserCheck className="w-4 h-4 text-indigo-700" />
          </div>
          <span className="font-serif text-2xl font-bold text-fiyma-espresso">{adminCount}</span>
          <p className="text-[10px] text-fiyma-espresso/50 mt-0.5">Catalog & order management</p>
        </div>

        <div className="bg-fiyma-cream-light p-4 rounded border border-fiyma-taupe/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-fiyma-espresso/60">
              Staff Members
            </span>
            <Users className="w-4 h-4 text-teal-700" />
          </div>
          <span className="font-serif text-2xl font-bold text-fiyma-espresso">{staffCount}</span>
          <p className="text-[10px] text-fiyma-espresso/50 mt-0.5">Operations & customer desk</p>
        </div>

        <div className="bg-fiyma-cream-light p-4 rounded border border-fiyma-taupe/30 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-fiyma-espresso/60">
              Active Accounts
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <span className="font-serif text-2xl font-bold text-emerald-800">{activeCount}</span>
          <p className="text-[10px] text-fiyma-espresso/50 mt-0.5">Enabled platform logins</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-fiyma-cream-light p-4 border border-fiyma-taupe/30 rounded flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
        {/* Role Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          {[
            { label: "All Administrative", value: "ALL" },
            { label: "Super Admins", value: UserRole.SUPER_ADMIN },
            { label: "Admins", value: UserRole.ADMIN },
            { label: "Staff", value: UserRole.STAFF },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setRoleFilter(tab.value)}
              className={`text-xs px-3 py-1.5 rounded transition-all font-medium whitespace-nowrap cursor-pointer ${
                roleFilter === tab.value
                  ? "bg-fiyma-berry text-fiyma-cream shadow-xs"
                  : "bg-fiyma-cream text-fiyma-espresso hover:bg-fiyma-taupe/20"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Status Filter + Search Input */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-fiyma-cream/60 border border-fiyma-taupe/40 px-3 py-2 rounded focus:outline-none focus:ring-1 focus:ring-fiyma-berry text-fiyma-espresso"
          >
            <option value="ALL">All Statuses</option>
            <option value={AccountStatus.ACTIVE}>Active Only</option>
            <option value={AccountStatus.SUSPENDED}>Suspended Only</option>
          </select>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-fiyma-espresso/40" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded text-fiyma-espresso"
            />
          </div>
        </div>
      </div>

      {/* Users Directory Table */}
      <div className="bg-fiyma-cream-light border border-fiyma-taupe/30 rounded shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-fiyma-espresso/50 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-fiyma-berry mb-2" />
            Loading management directory...
          </div>
        ) : users.length === 0 ? (
          <div className="py-20 text-center text-fiyma-espresso/50 text-xs">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No matching admin or staff records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-fiyma-taupe/30 text-fiyma-espresso/60 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Role Permissions</th>
                  <th className="py-3 px-4 font-semibold">Account Status</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Provisioned</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-fiyma-taupe/15">
                {users.map((u) => {
                  const isCurrent = u.id === currentUserId;

                  return (
                    <tr key={u.id} className="hover:bg-fiyma-cream/20">
                      {/* Name & Email */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-fiyma-taupe/20 border border-fiyma-taupe/40 flex items-center justify-center text-xs font-bold text-fiyma-espresso">
                            {u.firstName ? u.firstName[0] : "A"}
                            {u.lastName ? u.lastName[0] : ""}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-fiyma-espresso">
                                {u.firstName || "Admin"} {u.lastName || ""}
                              </p>
                              {isCurrent && (
                                <span className="bg-fiyma-taupe/30 text-fiyma-espresso text-[9px] font-bold px-1.5 py-0.2 rounded">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-fiyma-espresso/60">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold border shadow-2xs ${
                            u.role === UserRole.SUPER_ADMIN
                              ? "bg-fiyma-plum text-fiyma-cream border-fiyma-plum"
                              : u.role === UserRole.ADMIN
                              ? "bg-indigo-50 text-indigo-800 border-indigo-200"
                              : "bg-teal-50 text-teal-800 border-teal-200"
                          }`}
                        >
                          {u.role === UserRole.SUPER_ADMIN ? (
                            <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <UserCheck className="w-3 h-3 text-indigo-600" />
                          )}
                          {u.role.replace("_", " ")}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold border ${
                            u.status === AccountStatus.ACTIVE
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : "bg-rose-50 text-rose-800 border-rose-200"
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>

                      {/* Phone */}
                      <td className="py-3.5 px-4 text-fiyma-espresso/70">
                        {u.phone || <span className="text-fiyma-espresso/40">—</span>}
                      </td>

                      {/* Created Date */}
                      <td className="py-3.5 px-4 text-fiyma-espresso/60 text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        {isSuperAdmin ? (
                          <div className="flex items-center justify-end gap-2">
                            {/* Role change trigger */}
                            <button
                              onClick={() => setSelectedUserForRole(u)}
                              disabled={isCurrent}
                              title={isCurrent ? "Cannot demote your active account" : "Reassign role permissions"}
                              className="bg-fiyma-cream hover:bg-fiyma-cream-light border border-fiyma-taupe/40 text-fiyma-espresso hover:text-fiyma-berry px-2.5 py-1 rounded text-[10px] font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                            >
                              Assign Role
                            </button>

                            {/* Status toggle trigger */}
                            <button
                              onClick={() => setSelectedUserForStatus(u)}
                              disabled={isCurrent}
                              title={isCurrent ? "Cannot suspend your active account" : "Change account status"}
                              className={`px-2.5 py-1 rounded text-[10px] font-semibold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed border ${
                                u.status === AccountStatus.ACTIVE
                                  ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                                  : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                              }`}
                            >
                              {u.status === AccountStatus.ACTIVE ? "Suspend" : "Activate"}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-fiyma-espresso/40 italic">
                            Protected
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL: PROVISION NEW ADMIN ACCOUNT ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-xl rounded border border-fiyma-taupe/40 shadow-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-fiyma-taupe/30">
              <div>
                <h2 className="font-serif text-lg font-bold text-fiyma-espresso">
                  Provision Admin Account
                </h2>
                <p className="text-xs text-fiyma-espresso/60">
                  Create a new authorized administrator or staff login credential.
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    placeholder="e.g. Samuel"
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    placeholder="e.g. Adeleke"
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Email Address (Login ID) *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="adeleke@fiymadesigns.com"
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                  Temporary Initial Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded pr-20"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const temp = "Fiyma#" + Math.random().toString(36).slice(-8) + "!";
                      setNewPassword(temp);
                    }}
                    className="absolute right-2 top-2 text-[10px] bg-fiyma-taupe/30 hover:bg-fiyma-taupe/50 text-fiyma-espresso px-2 py-1 rounded cursor-pointer"
                  >
                    Generate
                  </button>
                </div>
                <p className="text-[10px] text-fiyma-espresso/50 mt-1">
                  The user can update this password after logging into the management portal.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Administrative Role Clearance *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as AdminCreatableRole)}
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  >
                    <option value={UserRole.ADMIN}>ADMIN (Catalog, Orders & Content)</option>
                    <option value={UserRole.SUPER_ADMIN}>SUPER_ADMIN (Full Governance & Security)</option>
                    <option value={UserRole.STAFF}>STAFF (Orders & Fulfillment Desk)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold uppercase tracking-wider text-[10px] text-fiyma-espresso mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as AccountStatus)}
                    className="w-full p-2.5 bg-fiyma-cream/60 border border-fiyma-taupe/40 focus:outline-none focus:ring-1 focus:ring-fiyma-berry rounded"
                  >
                    <option value={AccountStatus.ACTIVE}>ACTIVE (Can sign in immediately)</option>
                    <option value={AccountStatus.SUSPENDED}>SUSPENDED (Disabled login)</option>
                  </select>
                </div>
              </div>

              {/* Role explanation */}
              <div className="p-3 bg-fiyma-cream border border-fiyma-taupe/30 rounded text-[11px] text-fiyma-espresso/70 leading-relaxed">
                <strong>Access Note:</strong> Accounts with <code>ADMIN</code> or <code>SUPER_ADMIN</code> privileges are automatically routed to <code>/admin/dashboard</code> upon login. Regular customers cannot access administrative endpoints.
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-fiyma-taupe/20">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso rounded cursor-pointer hover:bg-fiyma-cream"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-6 py-2 bg-fiyma-berry hover:bg-fiyma-berry-hover text-fiyma-cream rounded font-medium flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-colors shadow-xs"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Provisioning Account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ASSIGN / UPDATE ROLE ================= */}
      {selectedUserForRole && (
        <div className="fixed inset-0 z-50 bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-md rounded border border-fiyma-taupe/40 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-fiyma-taupe/30">
              <div>
                <h3 className="font-serif text-base font-bold text-fiyma-espresso">
                  Assign Role Permissions
                </h3>
                <p className="text-xs text-fiyma-espresso/60">
                  Target: {selectedUserForRole.firstName} {selectedUserForRole.lastName} ({selectedUserForRole.email})
                </p>
              </div>
              <button
                onClick={() => setSelectedUserForRole(null)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-fiyma-espresso/70 leading-relaxed">
              Select the administrative clearance tier for this account. Changes apply immediately upon their next action.
            </p>

            <div className="space-y-2.5">
              {[
                {
                  role: UserRole.SUPER_ADMIN,
                  title: "SUPER_ADMIN",
                  desc: "Full governance, user provisioning, revenue analytics, catalog, and order pipeline controls.",
                  badge: "bg-fiyma-plum text-fiyma-cream",
                },
                {
                  role: UserRole.ADMIN,
                  title: "ADMIN",
                  desc: "Full catalog creation, lookbook curation, and order fulfillment status management.",
                  badge: "bg-indigo-50 text-indigo-800 border-indigo-200",
                },
                {
                  role: UserRole.STAFF,
                  title: "STAFF",
                  desc: "Order review, tailoring queue tracking, and customer measurement profile access.",
                  badge: "bg-teal-50 text-teal-800 border-teal-200",
                },
              ].map((opt) => (
                <button
                  key={opt.role}
                  onClick={() => handleUpdateRole(opt.role)}
                  disabled={isPending}
                  className={`w-full text-left p-3 rounded border transition-all cursor-pointer ${
                    selectedUserForRole.role === opt.role
                      ? "border-fiyma-berry bg-fiyma-berry/5 ring-1 ring-fiyma-berry"
                      : "border-fiyma-taupe/30 hover:border-fiyma-taupe bg-fiyma-cream/30"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-fiyma-espresso">{opt.title}</span>
                    {selectedUserForRole.role === opt.role && (
                      <span className="text-[10px] text-fiyma-berry font-bold uppercase">
                        Current Role
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-fiyma-espresso/60 leading-relaxed">{opt.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-fiyma-taupe/20">
              <button
                type="button"
                onClick={() => setSelectedUserForRole(null)}
                className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso rounded text-xs cursor-pointer hover:bg-fiyma-cream"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: STATUS TOGGLE CONFIRMATION ================= */}
      {selectedUserForStatus && (
        <div className="fixed inset-0 z-50 bg-fiyma-plum/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-fiyma-cream-light w-full max-w-md rounded border border-fiyma-taupe/40 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-fiyma-taupe/30">
              <h3 className="font-serif text-base font-bold text-fiyma-espresso">
                Confirm Status Modification
              </h3>
              <button
                onClick={() => setSelectedUserForStatus(null)}
                className="text-fiyma-espresso/60 hover:text-fiyma-berry p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-fiyma-espresso/70 leading-relaxed">
              Are you sure you want to change the status of{" "}
              <strong>
                {selectedUserForStatus.firstName} {selectedUserForStatus.lastName}
              </strong>{" "}
              ({selectedUserForStatus.email}) to{" "}
              <strong className="uppercase">
                {selectedUserForStatus.status === AccountStatus.ACTIVE ? "SUSPENDED" : "ACTIVE"}
              </strong>
              ?
            </p>

            {selectedUserForStatus.status === AccountStatus.ACTIVE ? (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-[11px] rounded leading-relaxed">
                <strong>Warning:</strong> Suspending this account will immediately revoke all active sessions. The user will be unable to log in to the management dashboard.
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] rounded leading-relaxed">
                Activating this account will allow the user to resume logging in with their existing credentials.
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-fiyma-taupe/20">
              <button
                type="button"
                onClick={() => setSelectedUserForStatus(null)}
                className="px-4 py-2 border border-fiyma-taupe/40 text-fiyma-espresso rounded text-xs cursor-pointer hover:bg-fiyma-cream"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  handleToggleStatus(
                    selectedUserForStatus.status === AccountStatus.ACTIVE
                      ? AccountStatus.SUSPENDED
                      : AccountStatus.ACTIVE
                  )
                }
                className={`px-5 py-2 rounded text-xs font-medium text-fiyma-cream shadow-xs transition-colors cursor-pointer disabled:opacity-50 ${
                  selectedUserForStatus.status === AccountStatus.ACTIVE
                    ? "bg-rose-700 hover:bg-rose-800"
                    : "bg-emerald-700 hover:bg-emerald-800"
                }`}
              >
                {isPending
                  ? "Updating..."
                  : selectedUserForStatus.status === AccountStatus.ACTIVE
                  ? "Confirm Suspension"
                  : "Confirm Activation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

