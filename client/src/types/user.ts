import type { User } from '@db/schema';

// Frontend user with additional fields
export interface FrontendUser extends User {
  role?: 'guest' | 'user' | 'admin';
  isAdmin?: boolean;
  hasCreatorProfile?: boolean;
}