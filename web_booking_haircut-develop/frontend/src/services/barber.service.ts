import axiosClient from "../api/axiosClient";
import type { IBarber, IBarberWithRelations, IBarberSchedule } from "../types/barber";

export interface IUpdateBarberProfilePayload {
  full_name?: string;
  email?: string;
  phone?: string;
  description?: string;
  level?: string;
}

export const barberService = {
  getBarbers: async (): Promise<IBarberWithRelations[]> => {
    try {
      const res = await axiosClient.get("/employees/public/barbers");
      const employees = res.data?.data || [];
      
      return employees.map((emp: any) => {
        const b = emp.barber;
        const u = emp.user;
        if (!b || !u) return null;
        
        return {
          ...b,
          userId: u.id,
          employeeId: emp.id,
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          avatar: u.avatarUrl || u.avatar,
        } as IBarberWithRelations;
      }).filter((b: any) => b !== null);
    } catch (error) {
      console.error("Failed to fetch public barbers:", error);
      return [];
    }
  },

  updateBarber: async (
    id: number,
    payload: Partial<IBarber>
  ): Promise<IBarber> => {
    const res = await axiosClient.patch<IBarber>(`/barbers/${id}`, payload);
    return res.data;
  },

  updateBarberProfile: async (
    barberId: number,
    userId: number,
    payload: IUpdateBarberProfilePayload
  ): Promise<void> => {
    const promises: Promise<any>[] = [];
    if (barberId) {
      promises.push(
        axiosClient.patch(`/barbers/${barberId}`, {
          description: payload.description,
          level: payload.level,
        })
      );
    }
    if (userId) {
      promises.push(
        axiosClient.patch(`/users/${userId}`, {
          full_name: payload.full_name,
          email: payload.email,
          phone: payload.phone,
        })
      );
    }
    await Promise.all(promises);
  },

  getSchedules: async (params?: { dateFrom?: string; dateTo?: string; limit?: number }): Promise<{ data: IBarberSchedule[] }> => {
    const res = await axiosClient.get("/barber-schedules", { params });
    return res.data;
  },

  getMySchedules: async (params?: { dateFrom?: string; dateTo?: string; limit?: number }): Promise<{ data: IBarberSchedule[] }> => {
    const res = await axiosClient.get("/barber-schedules/me", { params });
    return res.data;
  },

  bulkUpsertSchedules: async (schedules: IBarberSchedule[]) => {
    const res = await axiosClient.post("/barber-schedules/bulk", { schedules });
    return res.data;
  },
};