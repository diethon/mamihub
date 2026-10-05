export interface Review {
  id: string;
  authorId: string;
  productId?: string;
  sellerId?: string;
  rating: number;
  content: string;
  createdAt: string;
}
