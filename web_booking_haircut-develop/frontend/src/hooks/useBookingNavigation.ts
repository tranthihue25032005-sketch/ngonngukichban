import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { tl } from "../contexts/LanguageContext";

// Hook điều hướng Đặt lịch: Đã login -> vào trang booking, chưa login -> yêu cầu login
export function useBookingNavigation(serviceId?: number | null) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return useCallback(() => {
    if (isAuthenticated) {
      navigate(serviceId ? `/booking?serviceId=${serviceId}` : "/booking");
    } else {
      navigate("/login", { state: { message: tl("Bạn cần đăng nhập để đặt lịch", "Please sign in to book an appointment") } });
    }
  }, [isAuthenticated, navigate, serviceId]);
}