import { get, post } from "../../../shared/api/httpClient";
import type { AdminBooking, Booking, BookingRequest, BookingDecision } from "./types";

export async function requestBooking(data: BookingRequest): Promise<Booking> {
  return post<Booking>("/api/v1/bookings", data);
}

export async function getMyBookings(): Promise<Booking[]> {
  return get<Booking[]>("/api/v1/bookings/mine");
}

export async function getBookings(): Promise<AdminBooking[]> {
  return get<AdminBooking[]>("/api/v1/bookings");
}

export async function decideBooking(
  id: string,
  decision: BookingDecision
): Promise<Booking> {
  return post<Booking>(`/api/v1/bookings/${id}/decision`, decision);
}

export async function cancelBooking(id: string): Promise<void> {
  return post<void>(`/api/v1/bookings/${id}/cancel`);
}
