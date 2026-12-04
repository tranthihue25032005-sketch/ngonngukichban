import { useContext } from "react";
import { BookingContext } from "./BookingContext.context";

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (ctx === undefined) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return ctx;
}
