export interface LoginFormValues {
  identifier: string;
  password: string;
}

export interface RegisterFormValues {
  fullName: string;
  full_name?: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export type RegisterPayload = Omit<RegisterFormValues, "confirmPassword">;