export type PlatformRole = "USER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  role: PlatformRole;
  avatar?: string;
  avatarAlt?: string;
  avatarDescription?: string;
  location?: string;
  provinceCode?: string | null; provinceName?: string | null; wardCode?: string | null; wardName?: string | null;
  email?: string;
  emailVerified?: boolean;
  hasPassword?: boolean;
  rating?: number;
  joinedAt: string;
}
