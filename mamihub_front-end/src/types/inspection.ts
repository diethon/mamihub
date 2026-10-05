import type { MessageAttachment } from "./message";

export interface Courier {
  id: string;
  name: string;
  phone: string;
  avatar: string;
  avatarAlt: string;
  vehicleRegistration: string;
  rating: number;
  completedTrips: number;
}

export interface Inspection {
  id: string;
  orderId: string;
  shipmentId: string;
  courierId: string;
  deliveredAt: string;
  escrowSecondsRemaining: number;
  status: "IN_PROGRESS";
  proofs: MessageAttachment[];
}
