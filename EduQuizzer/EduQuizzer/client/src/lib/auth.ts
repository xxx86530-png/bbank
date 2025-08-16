import { apiRequest } from "./queryClient";
import type { User, InsertUser } from "@shared/schema";

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData extends InsertUser {}

export const authService = {
  async login(data: LoginData): Promise<User> {
    const response = await apiRequest("POST", "/api/auth/login", data);
    return response.json();
  },

  async register(data: RegisterData): Promise<User> {
    const response = await apiRequest("POST", "/api/auth/register", data);
    return response.json();
  },

  async logout(): Promise<void> {
    await apiRequest("POST", "/api/auth/logout");
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const response = await apiRequest("GET", "/api/auth/me");
      return response.json();
    } catch (error) {
      return null;
    }
  }
};
