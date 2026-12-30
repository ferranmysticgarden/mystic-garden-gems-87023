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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      app_events: {
        Row: {
          created_at: string
          device_id: string | null
          event_data: Json | null
          event_name: string
          id: string
          platform: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id?: string | null
          event_data?: Json | null
          event_name: string
          id?: string
          platform?: string | null
        }
        Update: {
          created_at?: string
          device_id?: string | null
          event_data?: Json | null
          event_name?: string
          id?: string
          platform?: string | null
        }
        Relationships: []
      }
      game_progress: {
        Row: {
          completed_levels: number[]
          created_at: string
          current_level: number
          current_streak: number | null
          gems: number
          hammer_count: number
          id: string
          last_life_refill: string
          last_login_date: string | null
          lives: number
          max_streak: number | null
          no_ads_until: string | null
          shuffle_count: number
          stars_earned: NonNullable<Json>
          streak_claimed_today: boolean | null
          undo_count: number
          unlimited_lives_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_levels?: number[]
          created_at?: string
          current_level?: number
          current_streak?: number | null
          gems?: number
          hammer_count?: number
          id?: string
          last_life_refill?: string
          last_login_date?: string | null
          lives?: number
          max_streak?: number | null
          no_ads_until?: string | null
          shuffle_count?: number
          stars_earned?: NonNullable<Json>
          streak_claimed_today?: boolean | null
          undo_count?: number
          unlimited_lives_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_levels?: number[]
          created_at?: string
          current_level?: number
          current_streak?: number | null
          gems?: number
          hammer_count?: number
          id?: string
          last_life_refill?: string
          last_login_date?: string | null
          lives?: number
          max_streak?: number | null
          no_ads_until?: string | null
          shuffle_count?: number
          stars_earned?: NonNullable<Json>
          streak_claimed_today?: boolean | null
          undo_count?: number
          unlimited_lives_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      piggy_bank: {
        Row: {
          created_at: string
          current_amount: number
          guest_session_id: string | null
          id: string
          is_unlocked: boolean
          last_deposit_at: string | null
          unlocked_at: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_amount?: number
          guest_session_id?: string | null
          id?: string
          is_unlocked?: boolean
          last_deposit_at?: string | null
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          current_amount?: number
          guest_session_id?: string | null
          id?: string
          is_unlocked?: boolean
          last_deposit_at?: string | null
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      processed_webhook_events: {
        Row: {
          id: string
          processed_at: string
          product_id: string
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id: string
          processed_at?: string
          product_id: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          id?: string
          processed_at?: string
          product_id?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      product_orders: {
        Row: {
          created_at: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          id: string
          notes: string | null
          player_level: number
          price_paid: number
          product_name: string
          shipping_address: string
          shipping_city: string
          shipping_country: string
          shipping_postal_code: string
          status: string
          stripe_session_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          id?: string
          notes?: string | null
          player_level?: number
          price_paid: number
          product_name: string
          shipping_address: string
          shipping_city: string
          shipping_country?: string
          shipping_postal_code: string
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          id?: string
          notes?: string | null
          player_level?: number
          price_paid?: number
          product_name?: string
          shipping_address?: string
          shipping_city?: string
          shipping_country?: string
          shipping_postal_code?: string
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          qualified_at: string | null
          redeemed_at: string
          referred_gems_granted: number
          referred_rewarded_at: string | null
          referred_user_id: string
          referrer_gems_granted: number
          referrer_rewarded_at: string | null
          referrer_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          qualified_at?: string | null
          redeemed_at?: string
          referred_gems_granted?: number
          referred_rewarded_at?: string | null
          referred_user_id: string
          referrer_gems_granted?: number
          referrer_rewarded_at?: string | null
          referrer_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          qualified_at?: string | null
          redeemed_at?: string
          referred_gems_granted?: number
          referred_rewarded_at?: string | null
          referred_user_id?: string
          referrer_gems_granted?: number
          referrer_rewarded_at?: string | null
          referrer_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      season_passes: {
        Row: {
          claimed_tiers: number[]
          created_at: string
          guest_session_id: string | null
          id: string
          is_premium: boolean
          premium_purchased_at: string | null
          progress_points: number
          season_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_tiers?: number[]
          created_at?: string
          guest_session_id?: string | null
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          progress_points?: number
          season_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          claimed_tiers?: number[]
          created_at?: string
          guest_session_id?: string | null
          id?: string
          is_premium?: boolean
          premium_purchased_at?: string | null
          progress_points?: number
          season_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_purchases: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_themes: {
        Row: {
          guest_session_id: string | null
          id: string
          level_at_unlock: number | null
          theme_id: string
          unlocked_at: string
          unlocked_method: Database["public"]["Enums"]["theme_unlock_method"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          guest_session_id?: string | null
          id?: string
          level_at_unlock?: number | null
          theme_id: string
          unlocked_at?: string
          unlocked_method: Database["public"]["Enums"]["theme_unlock_method"]
          user_id?: string | null
        }
        Update: {
          guest_session_id?: string | null
          id?: string
          level_at_unlock?: number | null
          theme_id?: string
          unlocked_at?: string
          unlocked_method?: Database["public"]["Enums"]["theme_unlock_method"]
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_ads_version_stats: { Args: { p_hours: number }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      theme_unlock_method: "level" | "purchase" | "gems"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
      theme_unlock_method: ["level", "purchase", "gems"],
    },
  },
} as const
