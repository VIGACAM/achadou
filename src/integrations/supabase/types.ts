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
      admin_audit_log: {
        Row: {
          action: string
          actor: string | null
          actor_email: string | null
          at: string
          entity: string
          entity_id: string | null
          id: number
          summary: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          actor_email?: string | null
          at?: string
          entity: string
          entity_id?: string | null
          id?: never
          summary?: string
        }
        Update: {
          action?: string
          actor?: string | null
          actor_email?: string | null
          at?: string
          entity?: string
          entity_id?: string | null
          id?: never
          summary?: string
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          email: string
        }
        Update: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          at: string
          detail: string | null
          device: string
          id: string
          marketplace: string | null
          name: string
          path: string
          product_id: string | null
          query: string | null
          results: number | null
          session_id: string | null
          source: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          detail?: string | null
          device?: string
          id: string
          marketplace?: string | null
          name: string
          path?: string
          product_id?: string | null
          query?: string | null
          results?: number | null
          session_id?: string | null
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          at?: string
          detail?: string | null
          device?: string
          id?: string
          marketplace?: string | null
          name?: string
          path?: string
          product_id?: string | null
          query?: string | null
          results?: number | null
          session_id?: string | null
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      collection_products: {
        Row: {
          collection_id: string
          product_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          product_id: string
          sort_order?: number
        }
        Update: {
          collection_id?: string
          product_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "collection_products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collection_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          description: string
          id: string
          image_url: string | null
          mode: string
          name: string
          rule_category_id: string | null
          rule_kind: string | null
          rule_marketplace_id: string | null
          rule_price_max: number | null
          rule_tag: string | null
          slug: string
          sort_order: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          mode?: string
          name: string
          rule_category_id?: string | null
          rule_kind?: string | null
          rule_marketplace_id?: string | null
          rule_price_max?: number | null
          rule_tag?: string | null
          slug: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          mode?: string
          name?: string
          rule_category_id?: string | null
          rule_kind?: string | null
          rule_marketplace_id?: string | null
          rule_price_max?: number | null
          rule_tag?: string | null
          slug?: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collections_rule_category_id_fkey"
            columns: ["rule_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "collections_rule_marketplace_id_fkey"
            columns: ["rule_marketplace_id"]
            isOneToOne: false
            referencedRelation: "marketplaces"
            referencedColumns: ["id"]
          },
        ]
      }
      discovery_sections: {
        Row: {
          enabled: boolean
          key: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          key?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      marketplaces: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          cta_label: string
          description: string
          glow: string
          id: string
          image_url: string | null
          name: string
          slug: string
          sort_order: number
          status: string
          target: string
          updated_at: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          cta_label?: string
          description?: string
          glow?: string
          id?: string
          image_url?: string | null
          name: string
          slug: string
          sort_order?: number
          status?: string
          target?: string
          updated_at?: string
          url?: string | null
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          cta_label?: string
          description?: string
          glow?: string
          id?: string
          image_url?: string | null
          name?: string
          slug?: string
          sort_order?: number
          status?: string
          target?: string
          updated_at?: string
          url?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          affiliate_url: string | null
          category_id: string | null
          code: string
          created_at: string
          currency: string
          description: string
          featured: boolean
          features: string[]
          gallery: string[]
          id: string
          image_url: string | null
          keywords: string[]
          kind: string
          language: string
          marketplace_id: string | null
          name: string
          original_url: string | null
          previous_price: number | null
          price: number | null
          price_updated_at: string | null
          search_text: string
          short_description: string
          slug: string
          status: string
          synonyms: string[]
          tags: string[]
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          affiliate_url?: string | null
          category_id?: string | null
          code: string
          created_at?: string
          currency?: string
          description?: string
          featured?: boolean
          features?: string[]
          gallery?: string[]
          id?: string
          image_url?: string | null
          keywords?: string[]
          kind?: string
          language?: string
          marketplace_id?: string | null
          name: string
          original_url?: string | null
          previous_price?: number | null
          price?: number | null
          price_updated_at?: string | null
          search_text?: string
          short_description?: string
          slug: string
          status?: string
          synonyms?: string[]
          tags?: string[]
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          affiliate_url?: string | null
          category_id?: string | null
          code?: string
          created_at?: string
          currency?: string
          description?: string
          featured?: boolean
          features?: string[]
          gallery?: string[]
          id?: string
          image_url?: string | null
          keywords?: string[]
          kind?: string
          language?: string
          marketplace_id?: string | null
          name?: string
          original_url?: string | null
          previous_price?: number | null
          price?: number | null
          price_updated_at?: string | null
          search_text?: string
          short_description?: string
          slug?: string
          status?: string
          synonyms?: string[]
          tags?: string[]
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_marketplace_id_fkey"
            columns: ["marketplace_id"]
            isOneToOne: false
            referencedRelation: "marketplaces"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
      search_synonyms: {
        Row: {
          created_at: string
          id: string
          norm_terms: string[]
          terms: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          norm_terms?: string[]
          terms: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          norm_terms?: string[]
          terms?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          at: string
          detail: string
          id: number
          kind: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          detail?: string
          id?: never
          kind: string
        }
        Update: {
          at?: string
          detail?: string
          id?: never
          kind?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      analytics_report: {
        Args: { _device?: string; _from: string; _source?: string; _to: string }
        Returns: Json
      }
      claim_admin_invite: { Args: Record<PropertyKey, never>; Returns: boolean }
      collection_product_ids: {
        Args: { _limit?: number; _slug: string }
        Returns: {
          id: string
          pos: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      norm: { Args: { _t: string }; Returns: string }
      popular_product_ids: {
        Args: { _days?: number; _limit?: number }
        Returns: {
          hits: number
          id: string
        }[]
      }
      rate_limit_hit: {
        Args: { _bucket: string; _limit: number; _window_seconds: number }
        Returns: boolean
      }
      related_product_ids: {
        Args: { _limit?: number; _slug: string }
        Returns: {
          id: string
          score: number
        }[]
      }
      revoke_admin_access: { Args: { _email: string }; Returns: boolean }
      search_products: {
        Args: {
          _category?: string
          _kind?: string
          _limit?: number
          _marketplace?: string
          _offset?: number
          _price_max?: number
          _q?: string
        }
        Returns: {
          affiliate_url: string
          category_name: string
          category_slug: string
          code: string
          created_at: string
          currency: string
          description: string
          featured: boolean
          features: string[]
          gallery: string[]
          id: string
          image_url: string
          kind: string
          marketplace_name: string
          marketplace_slug: string
          name: string
          previous_price: number
          price: number
          score: number
          short_description: string
          slug: string
          tags: string[]
          total: number
          video_url: string
        }[]
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
