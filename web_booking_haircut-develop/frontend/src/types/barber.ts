export interface IBarber {
  id: number;
  employeeId: number;
  level: string;
  description: string;
  averageRating: number;
  totalReviews: number;
  createdAt: string;
  updatedAt: string;
  isAvailable?: boolean;
  experienceYears?: number;
  specialty?: string;
}

export interface IBarberWithRelations extends IBarber {
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  userId?: number;
}

export interface IBarberSchedule {
  id?: number;
  barberId: number;
  workDate: string;
  startTime?: string | null;
  endTime?: string | null;
  status: 'WORKING' | 'OFF' | 'HOLIDAY';
}

export interface IBarberScheduleDB {
  id: number;
  barber_id: number;
  work_date: string;
  start_time: string;
  end_time: string;
  created_at: string;
}
