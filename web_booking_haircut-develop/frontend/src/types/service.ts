export interface IServiceCategory {
  id: number;
  name: string;
  description?: string;
  status: ServiceStatus;
  created_at?: string;
  updated_at?: string;
}

export interface CategoryFormValues {
  name: string;
  description?: string;
}

export type ServiceStatus = "ACTIVE" | "INACTIVE";

export interface IService {
  id: number;
  category_id: number;
  name: string;
  description?: string;
  duration_minutes: number;
  price: number;
  image_url?: string;
  is_spa: boolean;
  is_deposit_required: boolean;
  deposit_percent: number;
  commission_rate: number;
  status: ServiceStatus;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceFormValues {
    name: string;
    category_id: number;
    description?: string;
    duration_minutes: number;
    price: number;
    image_url?: string;
    is_spa: boolean;
    is_deposit_required: boolean;
    deposit_percent: number;
    commission_rate: number;
    status: ServiceStatus;
}