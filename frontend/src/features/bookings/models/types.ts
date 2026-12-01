export type BookingStatus =
  | "PENDING"
  | "NEGOTIATING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED";

export interface Booking {
  id: string;
  assetId: string;
  assetName?: string;
  userId: string;
  userName?: string;
  start: string;
  end: string;
  status: BookingStatus;
  purpose?: string;
  createdAt: string;
}

export interface AdminBooking extends Booking {
  requesterEmail: string | null;
  requesterRole: string | null;
  assetTypeName: string | null;
  locationName: string | null;
}

export interface BookingRequest {
  assetId: string;
  start: string;
  end: string;
  purpose?: string;
}

export interface BookingDecision {
  decision: "APPROVE" | "REJECT" | "NEGOTIATE";
  note?: string;
  proposedStart?: string;
  proposedEnd?: string;
}
