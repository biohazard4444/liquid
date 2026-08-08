export interface Worker {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  telegram?: string | null;
  isActive: boolean;
  userId?: string | null;
  role?: string;
  createdAt: string;
  updatedAt: string;
}
