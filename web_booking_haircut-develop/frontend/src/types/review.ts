export interface IReview {
  id: number;
  bookingId: number;
  customerId: number;
  barberId: number;
  barberRating: number; // 1 to 5
  comment?: string;
  imageUrl?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
  // Bổ sung các quan hệ trả về từ Backend
  customer?: {
    id: number;
    fullName: string;
    phone: string;
    avatarUrl?: string | null;
  };
  barber?: {
    id: number;
    employee?: {
      user?: {
        fullName: string;
        avatarUrl?: string | null;
      };
    };
  };
  booking?: {
    id: number;
    bookingCode: string;
    bookingDate: string;
  };
  serviceReviews?: IServiceReview[];
}

export interface IServiceReview {
  id: number;
  reviewId: number;
  bookingServiceId: number;
  rating: number;
  createdAt: string;
  updatedAt: string;
  bookingService?: {
    id: number;
    service?: {
      id: number;
      name: string;
    };
  };
}
