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
      account_calendars: {
        Row: {
          access_role: string
          account_id: string
          calendar_id: string
          is_primary: boolean
          selected: boolean
          summary: string
          user_id: string
        }
        Insert: {
          access_role?: string
          account_id: string
          calendar_id: string
          is_primary?: boolean
          selected?: boolean
          summary: string
          user_id: string
        }
        Update: {
          access_role?: string
          account_id?: string
          calendar_id?: string
          is_primary?: boolean
          selected?: boolean
          summary?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_calendars_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_events: {
        Row: {
          account_id: string
          all_day: boolean
          calendar_id: string
          day_key: string
          end_at: string | null
          end_date: string | null
          event_id: string
          html_link: string | null
          location: string | null
          start_at: string | null
          start_date: string | null
          summary: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          all_day?: boolean
          calendar_id: string
          day_key: string
          end_at?: string | null
          end_date?: string | null
          event_id: string
          html_link?: string | null
          location?: string | null
          start_at?: string | null
          start_date?: string | null
          summary: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          all_day?: boolean
          calendar_id?: string
          day_key?: string
          end_at?: string | null
          end_date?: string | null
          event_id?: string
          html_link?: string | null
          location?: string | null
          start_at?: string | null
          start_date?: string | null
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_messages: {
        Row: {
          account_id: string
          link: string | null
          message_id: string
          received_at: string | null
          sender: string
          snippet: string
          subject: string
          thread_id: string | null
          unread: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          link?: string | null
          message_id: string
          received_at?: string | null
          sender?: string
          snippet?: string
          subject?: string
          thread_id?: string | null
          unread?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          link?: string | null
          message_id?: string
          received_at?: string | null
          sender?: string
          snippet?: string
          subject?: string
          thread_id?: string | null
          unread?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_messages_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_ranges: {
        Row: {
          account_id: string
          from_day: string
          id: string
          synced_at: string
          to_day: string
          user_id: string
        }
        Insert: {
          account_id: string
          from_day: string
          id?: string
          synced_at?: string
          to_day: string
          user_id: string
        }
        Update: {
          account_id?: string
          from_day?: string
          id?: string
          synced_at?: string
          to_day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_ranges_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cloud_kids: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cloud_notes: {
        Row: {
          body: string
          created_at: string
          id: string
          local_id: string
          pinned: boolean
          title: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          local_id: string
          pinned?: boolean
          title?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          local_id?: string
          pinned?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      cloud_tasks: {
        Row: {
          created_at: string
          done: boolean
          due: string | null
          id: string
          local_id: string
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          done?: boolean
          due?: string | null
          id?: string
          local_id: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          due?: string | null
          id?: string
          local_id?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      connector_status: {
        Row: {
          connected_at: string | null
          connector_id: string
          error: string | null
          last_sync_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          connected_at?: string | null
          connector_id: string
          error?: string | null
          last_sync_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          connected_at?: string | null
          connector_id?: string
          error?: string | null
          last_sync_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_briefs: {
        Row: {
          brief_date: string
          content: string
          generated_at: string
          user_id: string
        }
        Insert: {
          brief_date: string
          content: string
          generated_at?: string
          user_id: string
        }
        Update: {
          brief_date?: string
          content?: string
          generated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      google_account_links: {
        Row: {
          account_id: string
          connected_at: string | null
          connection_key_ciphertext: string | null
          connector_id: string
          error: string | null
          gateway_app_user_id: string
          id: string
          last_sync_at: string | null
          scopes: string[]
          status: string
          updated_at: string
          user_id: string
          verified_email: string | null
        }
        Insert: {
          account_id: string
          connected_at?: string | null
          connection_key_ciphertext?: string | null
          connector_id: string
          error?: string | null
          gateway_app_user_id: string
          id?: string
          last_sync_at?: string | null
          scopes?: string[]
          status?: string
          updated_at?: string
          user_id: string
          verified_email?: string | null
        }
        Update: {
          account_id?: string
          connected_at?: string | null
          connection_key_ciphertext?: string | null
          connector_id?: string
          error?: string | null
          gateway_app_user_id?: string
          id?: string
          last_sync_at?: string | null
          scopes?: string[]
          status?: string
          updated_at?: string
          user_id?: string
          verified_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "google_account_links_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      google_accounts: {
        Row: {
          created_at: string
          expected_email: string | null
          id: string
          is_legacy: boolean
          label: string
          sort: number
          user_id: string
        }
        Insert: {
          created_at?: string
          expected_email?: string | null
          id?: string
          is_legacy?: boolean
          label: string
          sort?: number
          user_id: string
        }
        Update: {
          created_at?: string
          expected_email?: string | null
          id?: string
          is_legacy?: boolean
          label?: string
          sort?: number
          user_id?: string
        }
        Relationships: []
      }
      google_calendars: {
        Row: {
          calendar_id: string
          is_primary: boolean
          summary: string
          user_id: string
        }
        Insert: {
          calendar_id: string
          is_primary?: boolean
          summary?: string
          user_id: string
        }
        Update: {
          calendar_id?: string
          is_primary?: boolean
          summary?: string
          user_id?: string
        }
        Relationships: []
      }
      google_event_writes: {
        Row: {
          account_id: string
          calendar_id: string
          created_at: string
          error: string | null
          google_event_id: string
          html_link: string | null
          idempotency_key: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_id: string
          calendar_id: string
          created_at?: string
          error?: string | null
          google_event_id: string
          html_link?: string | null
          idempotency_key: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          calendar_id?: string
          created_at?: string
          error?: string | null
          google_event_id?: string
          html_link?: string | null
          idempotency_key?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_event_writes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      google_oauth_attempts: {
        Row: {
          account_id: string
          connector_id: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          gateway_app_user_id: string
          id: string
          scopes: string[]
          user_id: string
        }
        Insert: {
          account_id: string
          connector_id: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          gateway_app_user_id?: string
          id?: string
          scopes: string[]
          user_id: string
        }
        Update: {
          account_id?: string
          connector_id?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          gateway_app_user_id?: string
          id?: string
          scopes?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_oauth_attempts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "google_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      synced_events: {
        Row: {
          all_day: boolean
          calendar_id: string
          day_key: string
          end_at: string | null
          end_date: string | null
          event_id: string
          html_link: string | null
          location: string | null
          start_at: string | null
          start_date: string | null
          summary: string
          updated_at: string
          user_id: string
        }
        Insert: {
          all_day?: boolean
          calendar_id: string
          day_key: string
          end_at?: string | null
          end_date?: string | null
          event_id: string
          html_link?: string | null
          location?: string | null
          start_at?: string | null
          start_date?: string | null
          summary?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          all_day?: boolean
          calendar_id?: string
          day_key?: string
          end_at?: string | null
          end_date?: string | null
          event_id?: string
          html_link?: string | null
          location?: string | null
          start_at?: string | null
          start_date?: string | null
          summary?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      synced_messages: {
        Row: {
          link: string | null
          message_id: string
          received_at: string | null
          sender: string
          snippet: string
          subject: string
          thread_id: string | null
          unread: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          link?: string | null
          message_id: string
          received_at?: string | null
          sender?: string
          snippet?: string
          subject?: string
          thread_id?: string | null
          unread?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          link?: string | null
          message_id?: string
          received_at?: string | null
          sender?: string
          snippet?: string
          subject?: string
          thread_id?: string | null
          unread?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      synced_ranges: {
        Row: {
          from_day: string
          id: string
          synced_at: string
          to_day: string
          user_id: string
        }
        Insert: {
          from_day: string
          id?: string
          synced_at?: string
          to_day: string
          user_id: string
        }
        Update: {
          from_day?: string
          id?: string
          synced_at?: string
          to_day?: string
          user_id?: string
        }
        Relationships: []
      }
      user_docs: {
        Row: {
          data: Json
          key: string
          updated_at: string
          user_id: string
        }
        Insert: {
          data: Json
          key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_items: {
        Row: {
          coll: string
          created_at: string
          data: Json
          id: string
          item_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          coll: string
          created_at?: string
          data: Json
          id?: string
          item_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          coll?: string
          created_at?: string
          data?: Json
          id?: string
          item_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          daily_enabled: boolean
          daily_time: string
          last_scheduled_date: string | null
          selected_calendars: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          daily_enabled?: boolean
          daily_time?: string
          last_scheduled_date?: string | null
          selected_calendars?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_enabled?: boolean
          daily_time?: string
          last_scheduled_date?: string | null
          selected_calendars?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
