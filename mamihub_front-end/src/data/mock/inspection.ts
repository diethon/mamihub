import type { Courier, Inspection } from "../../types/inspection";

export const mockCouriers: Courier[] = [
  {
    id: "courier-tran-van-nam",
    name: "Trần Văn Nam",
    phone: "0912345678",
    avatar: "/assets/images/2f8279bf50ea8aea.jpg",
    avatarAlt:
      "Warm smiling Vietnamese male courier in delivery uniform with a gentle posture standing near a front door in daytime soft lighting",
    vehicleRegistration: "29E1-884.21",
    rating: 4.98,
    completedTrips: 842,
  },
];
export const mockInspections: Inspection[] = [
  {
    id: "inspection-express",
    orderId: "MB-89240185",
    shipmentId: "shipment-express",
    courierId: "courier-tran-van-nam",
    deliveredAt: "2026-10-03T14:02:00+07:00",
    escrowSecondsRemaining: 172702,
    status: "IN_PROGRESS",
    proofs: [
      {
        image: "/assets/images/c18ac3281be97149.jpg",
        alt: "Close up photograph of intact silver tamper-evident security seal on cardboard package for mother and baby essentials with clear MamiHub stamp",
      },
      {
        image: "/assets/images/868f73b225b5dddd.jpg",
        alt: "Xe đẩy Aprica Karoon Air hồng pastel đồng kiểm",
      },
      {
        image: "/assets/images/a0f69dd72876c62b.jpg",
        alt: "Vietnamese mother testing folded compact baby stroller mechanism right at modern apartment door with friendly smiling courier watching politely",
      },
    ],
  },
];
