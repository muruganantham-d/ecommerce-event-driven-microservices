export type UserRole = 'USER' | 'ADMIN';

export type RequestUser = {
  id: string;
  email: string;
  role: UserRole;
};
