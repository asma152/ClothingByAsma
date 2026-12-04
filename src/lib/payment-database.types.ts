type PaymentStatus = "not_required" | "pending" | "paid" | "failed";

type OrderRow = {
  id: string;
  public_reference: string;
  status: string;
  customer_name: string;
  phone: string;
  email: string | null;
  total_tnd: number;
  payment_method: "cash_on_delivery" | "konnect";
  payment_status: PaymentStatus;
  payment_reference: string | null;
  payment_url: string | null;
  payment_expires_at: string | null;
  payment_paid_at: string | null;
  updated_at: string;
};

export type PaymentDatabase = {
  public: {
    Tables: {
      orders: {
        Row: OrderRow;
        Insert: Partial<OrderRow>;
        Update: Partial<OrderRow>;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: {
      release_konnect_order: {
        Args: { p_order_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};