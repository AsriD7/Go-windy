export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "customer" | "admin";
export type BookingStatus =
  | "pending_payment"
  | "pending_verification"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "expired";
export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "verified"
  | "rejected";
export type RentalStatus =
  | "not_picked_up"
  | "rented"
  | "awaiting_return"
  | "completed"
  | "overdue";
export type PaymentMethodType = "bank_transfer" | "qris";
export type FeedbackCategory =
  | "unit"
  | "service"
  | "app"
  | "suggestion"
  | "complaint";
export type FeedbackStatus = "new" | "reviewed" | "resolved";
export type NotificationType =
  | "payment_verified"
  | "payment_rejected"
  | "broadcast"
  | "system";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          phone: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          code: string;
          description: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          code: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          code?: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bikes: {
        Row: {
          id: string;
          category_id: string;
          name: string;
          slug: string;
          description: string | null;
          specs: Json;
          hourly_rate: number;
          image_url: string | null;
          stock: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          name: string;
          slug: string;
          description?: string | null;
          specs?: Json;
          hourly_rate: number;
          stock?: number;
          image_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          specs?: Json;
          hourly_rate?: number;
          image_url?: string | null;
          stock?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bikes_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          }
        ];
      };
      payment_methods: {
        Row: {
          id: string;
          code: string;
          name: string;
          type: PaymentMethodType;
          account_number: string | null;
          account_holder: string | null;
          qris_image_url: string | null;
          instructions: string | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          name: string;
          type: PaymentMethodType;
          account_number?: string | null;
          account_holder?: string | null;
          qris_image_url?: string | null;
          instructions?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          name?: string;
          type?: PaymentMethodType;
          account_number?: string | null;
          account_holder?: string | null;
          qris_image_url?: string | null;
          instructions?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          id: number;
          buffer_minutes: number;
          hold_minutes: number;
          cancel_window_minutes: number;
          min_rental_hours: number;
          max_rental_hours: number;
          open_time: string;
          close_time: string;
          rental_policy: string;
          refund_policy: string;
          admin_whatsapp: string | null;
          admin_phone: string | null;
          updated_at: string;
        };
        Insert: {
          id?: number;
          buffer_minutes?: number;
          hold_minutes?: number;
          cancel_window_minutes?: number;
          min_rental_hours?: number;
          max_rental_hours?: number;
          open_time?: string;
          close_time?: string;
          rental_policy?: string;
          refund_policy?: string;
          admin_whatsapp?: string | null;
          admin_phone?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: number;
          buffer_minutes?: number;
          hold_minutes?: number;
          cancel_window_minutes?: number;
          min_rental_hours?: number;
          max_rental_hours?: number;
          open_time?: string;
          close_time?: string;
          rental_policy?: string;
          refund_policy?: string;
          admin_whatsapp?: string | null;
          admin_phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      locations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          area: string | null;
          address: string;
          landmark: string | null;
          operating_hours: string;
          maps_url: string | null;
          latitude: number | null;
          longitude: number | null;
          is_open: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          area?: string | null;
          address: string;
          landmark?: string | null;
          operating_hours?: string;
          maps_url?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          is_open?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          area?: string | null;
          address?: string;
          landmark?: string | null;
          operating_hours?: string;
          maps_url?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          is_open?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          booking_code: string;
          user_id: string;
          start_time: string;
          end_time: string;
          buffer_minutes: number;
          effective_end_time: string;
          duration_hours: number;
          total_amount: number;
          booking_status: BookingStatus;
          payment_status: PaymentStatus;
          rental_status: RentalStatus;
          hold_expires_at: string | null;
          picked_up_at: string | null;
          returned_at: string | null;
          cancelled_at: string | null;
          cancellation_reason: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_code: string;
          user_id: string;
          start_time: string;
          end_time: string;
          buffer_minutes?: number;
          effective_end_time: string;
          duration_hours: number;
          total_amount: number;
          booking_status?: BookingStatus;
          payment_status?: PaymentStatus;
          rental_status?: RentalStatus;
          hold_expires_at?: string | null;
          picked_up_at?: string | null;
          returned_at?: string | null;
          cancelled_at?: string | null;
          cancellation_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          booking_code?: string;
          user_id?: string;
          start_time?: string;
          end_time?: string;
          buffer_minutes?: number;
          effective_end_time?: string;
          duration_hours?: number;
          total_amount?: number;
          booking_status?: BookingStatus;
          payment_status?: PaymentStatus;
          rental_status?: RentalStatus;
          hold_expires_at?: string | null;
          picked_up_at?: string | null;
          returned_at?: string | null;
          cancelled_at?: string | null;
          cancellation_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      booking_items: {
        Row: {
          id: string;
          booking_id: string;
          bike_id: string;
          unit_code: string | null;
          bike_name: string;
          hourly_rate: number;
          subtotal: number;
          quantity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          bike_id: string;
          unit_code?: string | null;
          bike_name: string;
          hourly_rate: number;
          subtotal: number;
          quantity?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          booking_id?: string;
          bike_id?: string;
          unit_code?: string;
          bike_name?: string;
          hourly_rate?: number;
          subtotal?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "booking_items_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "booking_items_bike_id_fkey";
            columns: ["bike_id"];
            isOneToOne: false;
            referencedRelation: "bikes";
            referencedColumns: ["id"];
          }
        ];
      };
      payments: {
        Row: {
          id: string;
          booking_id: string;
          payment_method_id: string;
          amount: number;
          status: PaymentStatus;
          proof_url: string | null;
          uploaded_at: string | null;
          verified_by: string | null;
          verified_at: string | null;
          rejection_reason: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          payment_method_id: string;
          amount: number;
          status?: PaymentStatus;
          proof_url?: string | null;
          uploaded_at?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          rejection_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          booking_id?: string;
          payment_method_id?: string;
          amount?: number;
          status?: PaymentStatus;
          proof_url?: string | null;
          uploaded_at?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          rejection_reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_payment_method_id_fkey";
            columns: ["payment_method_id"];
            isOneToOne: false;
            referencedRelation: "payment_methods";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "payments_verified_by_fkey";
            columns: ["verified_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      customer_feedbacks: {
        Row: {
          id: string;
          user_id: string | null;
          booking_id: string | null;
          category: FeedbackCategory;
          rating: number | null;
          message: string;
          status: FeedbackStatus;
          admin_note: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          booking_id?: string | null;
          category?: FeedbackCategory;
          rating?: number | null;
          message: string;
          status?: FeedbackStatus;
          admin_note?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          booking_id?: string | null;
          category?: FeedbackCategory;
          rating?: number | null;
          message?: string;
          status?: FeedbackStatus;
          admin_note?: string | null;
          resolved_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customer_feedbacks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "customer_feedbacks_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          }
        ];
      };
      passkey_credentials: {
        Row: {
          id: string;
          user_id: string;
          credential_id: string;
          public_key: string;
          counter: number;
          transports: string[];
          device_label: string | null;
          created_at: string;
          last_used_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          credential_id: string;
          public_key: string;
          counter?: number;
          transports?: string[];
          device_label?: string | null;
          created_at?: string;
          last_used_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          credential_id?: string;
          public_key?: string;
          counter?: number;
          transports?: string[];
          device_label?: string | null;
          created_at?: string;
          last_used_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "passkey_credentials_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: NotificationType;
          title: string;
          message: string;
          booking_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type?: NotificationType;
          title: string;
          message: string;
          booking_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: NotificationType;
          title?: string;
          message?: string;
          booking_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: UserRole;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      expire_stale_holds: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      generate_booking_code: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      cancel_customer_booking: {
        Args: {
          p_booking_id: string;
          p_reason?: string | null;
        };
        Returns: Json;
      };
      submit_payment_proof: {
        Args: {
          p_booking_id: string;
          p_proof_url: string;
          p_notes?: string | null;
        };
        Returns: Json;
      };
      check_bikes_availability: {
        Args: {
          p_items: Json;
          p_start_time: string;
          p_end_time: string;
        };
        Returns: {
          bike_id: string;
          stock: number;
          booked: number;
          requested: number;
          remaining: number;
          is_available: boolean;
        }[];
      };
      create_booking_with_stock: {
        Args: {
          p_items: Json;
          p_start_time: string;
          p_end_time: string;
          p_payment_method_id: string;
          p_notes?: string | null;
        };
        Returns: Json;
      };
      check_bike_availability: {
        Args: {
          p_bike_ids: string[];
          p_start_time: string;
          p_end_time: string;
        };
        Returns: {
          bike_id: string;
          is_available: boolean;
          conflict_reason: string | null;
        }[];
      };
    };
    Enums: {
      user_role: UserRole;
      booking_status: BookingStatus;
      payment_status: PaymentStatus;
      rental_status: RentalStatus;
      payment_method_type: PaymentMethodType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Bike = Database["public"]["Tables"]["bikes"]["Row"];
export type PaymentMethod = Database["public"]["Tables"]["payment_methods"]["Row"];
export type Settings = Database["public"]["Tables"]["settings"]["Row"];
export type Location = Database["public"]["Tables"]["locations"]["Row"];
export type Booking = Database["public"]["Tables"]["bookings"]["Row"];
export type BookingItem = Database["public"]["Tables"]["booking_items"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type CustomerFeedback =
  Database["public"]["Tables"]["customer_feedbacks"]["Row"];
export type Notification =
  Database["public"]["Tables"]["notifications"]["Row"];
