export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      donation_contacts: {
        Row: {
          contact: string
          donation_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          donation_id: string
          user_id?: string
        }
        Update: {
          contact?: string
          donation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "donation_contacts_donation_id_fkey"
            columns: ["donation_id"]
            isOneToOne: true
            referencedRelation: "donations"
            referencedColumns: ["id"]
          },
        ]
      }
      donations: {
        Row: {
          available_until: string | null
          claimed_at: string | null
          claimed_by: string | null
          contact: string
          created_at: string
          id: string
          location: string
          notes: string | null
          quantity: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          available_until?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          contact?: string
          created_at?: string
          id?: string
          location: string
          notes?: string | null
          quantity?: string | null
          title: string
          user_id?: string
        }
        Update: {
          available_until?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          contact?: string
          created_at?: string
          id?: string
          location?: string
          notes?: string | null
          quantity?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      food_images: {
        Row: {
          created_at: string
          image: string
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          image: string
          key: string
        }
        Update: {
          created_at?: string
          image?: string
          key?: string
        }
        Relationships: []
      }
      foods: {
        Row: {
          category: string | null
          created_at: string
          expiry: string
          id: string
          name: string
          price: number | null
          quantity: number | null
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          expiry: string
          id?: string
          name: string
          price?: number | null
          quantity?: number | null
          unit?: string
          user_id?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          expiry?: string
          id?: string
          name?: string
          price?: number | null
          quantity?: number | null
          unit?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          created_at: string
          device_label: string | null
          id: string
          last_seen_at: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_label?: string | null
          id?: string
          last_seen_at?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_label?: string | null
          id?: string
          last_seen_at?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_deliveries: {
        Row: {
          body: string
          created_at: string
          error: string | null
          food_id: string
          id: string
          kind: string
          sent_at: string | null
          slot_start: string
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          error?: string | null
          food_id: string
          id?: string
          kind: string
          sent_at?: string | null
          slot_start: string
          status?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          error?: string | null
          food_id?: string
          id?: string
          kind?: string
          sent_at?: string | null
          slot_start?: string
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_deliveries_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
        ]
      }
      savings_entries: {
        Row: {
          amount: number
          created_at: string
          id: string
          kg: number
          name: string
          used_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          kg?: number
          name: string
          used_on?: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kg?: number
          name?: string
          used_on?: string
          user_id?: string
        }
        Relationships: []
      }
      waste_entries: {
        Row: {
          cost_lost: number
          created_at: string
          id: string
          kg: number
          name: string
          quantity: number | null
          reason: string
          unit: string
          user_id: string
          wasted_on: string
        }
        ComputedFields: never
        Insert: {
          cost_lost?: number
          created_at?: string
          id?: string
          kg?: number
          name: string
          quantity?: number | null
          reason?: string
          unit?: string
          user_id?: string
          wasted_on?: string
        }
        Update: {
          cost_lost?: number
          created_at?: string
          id?: string
          kg?: number
          name?: string
          quantity?: number | null
          reason?: string
          unit?: string
          user_id?: string
          wasted_on?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_expiry_reminders: {
        Args: { p_limit?: number }
        Returns: {
          body: string
          delivery_id: string
          food_name: string
          kind: string
          title: string
          user_id: string
        }[]
      }
      purge_expired_foods: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
