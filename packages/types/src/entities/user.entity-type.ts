/** Matches TypeORM Role enum (main DB). */
export type RoleType = "ADMIN" | "USER";

export type JWTUserType = {
  role: RoleType;
  id: string;
  language?: string;
};

/** Matches TypeORM UserEntity (main DB users table). */
export type IUserEntity = {
  id: string;
  name: string;
  email: string;
  password: string | null;
  role: RoleType;
  language: string | null;
  /** Seeded demo account (any password when demo login is enabled). */
  isDemoAccount?: boolean;
  /** Sessions started before this moment are over. */
  passwordChangedAt?: Date | null;
  currentTenantViewId: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
};

/** User entity without sensitive fields (e.g. for API responses). */
export type UserTypeReturn = Omit<IUserEntity, "password">;
