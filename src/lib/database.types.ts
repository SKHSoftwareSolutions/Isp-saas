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
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity: {
        Row: {
          created_at: string
          id: string
          message: string
          org_id: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          org_id: string
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          org_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      clients: {
        Row: {
          address: string
          archived_at: string | null
          billing_day: number | null
          city: string | null
          cnic: string | null
          created_at: string
          id: string
          joined_at: string
          name: string
          onu: string | null
          org_id: string
          package_id: string | null
          phone: string
          pppoe_password_encrypted: string | null
          price_paisa: number | null
          router_id: string | null
          speed_mbps: number | null
          status: string
          username: string | null
        }
        Insert: {
          address: string
          archived_at?: string | null
          billing_day?: number | null
          city?: string | null
          cnic?: string | null
          created_at?: string
          id?: string
          joined_at?: string
          name: string
          onu?: string | null
          org_id: string
          package_id?: string | null
          phone: string
          pppoe_password_encrypted?: string | null
          price_paisa?: number | null
          router_id?: string | null
          speed_mbps?: number | null
          status?: string
          username?: string | null
        }
        Update: {
          address?: string
          archived_at?: string | null
          billing_day?: number | null
          city?: string | null
          cnic?: string | null
          created_at?: string
          id?: string
          joined_at?: string
          name?: string
          onu?: string | null
          org_id?: string
          package_id?: string | null
          phone?: string
          pppoe_password_encrypted?: string | null
          price_paisa?: number | null
          router_id?: string | null
          speed_mbps?: number | null
          status?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "clients_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clients_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "public_isp_packages"
            referencedColumns: ["package_id"]
          },
          {
            foreignKeyName: "clients_router_id_fkey"
            columns: ["router_id"]
            isOneToOne: false
            referencedRelation: "routers"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paisa: number
          client_id: string
          created_at: string
          due_date: string
          id: string
          invoice_number: number | null
          issued_date: string
          org_id: string
          period_month: number | null
          period_year: number | null
        }
        Insert: {
          amount_paisa: number
          client_id: string
          created_at?: string
          due_date: string
          id?: string
          invoice_number?: number | null
          issued_date?: string
          org_id: string
          period_month?: number | null
          period_year?: number | null
        }
        Update: {
          amount_paisa?: number
          client_id?: string
          created_at?: string
          due_date?: string
          id?: string
          invoice_number?: number | null
          issued_date?: string
          org_id?: string
          period_month?: number | null
          period_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      lifecycle_emails_sent: {
        Row: {
          detail: string
          email_type: string
          id: number
          org_id: string
          sent_at: string
        }
        Insert: {
          detail?: string
          email_type: string
          id?: never
          org_id: string
          sent_at?: string
        }
        Update: {
          detail?: string
          email_type?: string
          id?: never
          org_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lifecycle_emails_sent_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lifecycle_emails_sent_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          client_id: string
          direction: string
          id: string
          org_id: string
          sent_at: string
          status: string
          template: string | null
          wa_message_id: string | null
        }
        Insert: {
          body: string
          client_id: string
          direction: string
          id?: string
          org_id: string
          sent_at?: string
          status?: string
          template?: string | null
          wa_message_id?: string | null
        }
        Update: {
          body?: string
          client_id?: string
          direction?: string
          id?: string
          org_id?: string
          sent_at?: string
          status?: string
          template?: string | null
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      org_members: {
        Row: {
          created_at: string
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          org_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      organizations: {
        Row: {
          auto_reconnect_on_payment: boolean
          auto_suspend_after_days: number | null
          city: string
          created_at: string
          default_due_day: number
          id: string
          is_public_page_enabled: boolean
          logo_url: string | null
          name: string
          next_invoice_number: number
          next_receipt_number: number
          owner_cnic: string | null
          phone: string
          plan: string | null
          send_payment_thankyou: boolean
          slug: string
          suspended: boolean
          suspended_reason: string | null
          trial_ends_at: string
          upgraded_at: string | null
          whatsapp_number: string | null
          whatsapp_phone_number_id: string | null
          whatsapp_sender_name: string | null
          whatsapp_token_encrypted: string | null
        }
        Insert: {
          auto_reconnect_on_payment?: boolean
          auto_suspend_after_days?: number | null
          city: string
          created_at?: string
          default_due_day?: number
          id?: string
          is_public_page_enabled?: boolean
          logo_url?: string | null
          name: string
          next_invoice_number?: number
          next_receipt_number?: number
          owner_cnic?: string | null
          phone: string
          plan?: string | null
          send_payment_thankyou?: boolean
          slug: string
          suspended?: boolean
          suspended_reason?: string | null
          trial_ends_at: string
          upgraded_at?: string | null
          whatsapp_number?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_sender_name?: string | null
          whatsapp_token_encrypted?: string | null
        }
        Update: {
          auto_reconnect_on_payment?: boolean
          auto_suspend_after_days?: number | null
          city?: string
          created_at?: string
          default_due_day?: number
          id?: string
          is_public_page_enabled?: boolean
          logo_url?: string | null
          name?: string
          next_invoice_number?: number
          next_receipt_number?: number
          owner_cnic?: string | null
          phone?: string
          plan?: string | null
          send_payment_thankyou?: boolean
          slug?: string
          suspended?: boolean
          suspended_reason?: string | null
          trial_ends_at?: string
          upgraded_at?: string | null
          whatsapp_number?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_sender_name?: string | null
          whatsapp_token_encrypted?: string | null
        }
        Relationships: []
      }
      packages: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          name: string
          org_id: string
          price_paisa: number
          speed_mbps: number
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
          price_paisa: number
          speed_mbps: number
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          price_paisa?: number
          speed_mbps?: number
        }
        Relationships: [
          {
            foreignKeyName: "packages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_paisa: number
          created_at: string
          id: string
          invoice_id: string
          method: string
          org_id: string
          paid_at: string
          receipt_number: number | null
        }
        Insert: {
          amount_paisa: number
          created_at?: string
          id?: string
          invoice_id: string
          method: string
          org_id: string
          paid_at?: string
          receipt_number?: number | null
        }
        Update: {
          amount_paisa?: number
          created_at?: string
          id?: string
          invoice_id?: string
          method?: string
          org_id?: string
          paid_at?: string
          receipt_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      pending_router_actions: {
        Row: {
          action: string
          client_id: string
          created_at: string
          id: string
          last_error: string | null
          org_id: string
          resolved_at: string | null
          router_id: string
          username: string
        }
        Insert: {
          action: string
          client_id: string
          created_at?: string
          id?: string
          last_error?: string | null
          org_id: string
          resolved_at?: string | null
          router_id: string
          username: string
        }
        Update: {
          action?: string
          client_id?: string
          created_at?: string
          id?: string
          last_error?: string | null
          org_id?: string
          resolved_at?: string | null
          router_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "pending_router_actions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_router_actions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pending_router_actions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
          {
            foreignKeyName: "pending_router_actions_router_id_fkey"
            columns: ["router_id"]
            isOneToOne: false
            referencedRelation: "routers"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_hits: {
        Row: {
          action: string
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      reminder_log: {
        Row: {
          created_at: string
          id: string
          invoice_id: string
          org_id: string
          sent_on_date: string
          template: string
        }
        Insert: {
          created_at?: string
          id?: string
          invoice_id: string
          org_id: string
          sent_on_date: string
          template: string
        }
        Update: {
          created_at?: string
          id?: string
          invoice_id?: string
          org_id?: string
          sent_on_date?: string
          template?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_log_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoice_balances"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "reminder_log_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminder_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      routers: {
        Row: {
          allow_self_signed_cert: boolean
          api_password_encrypted: string | null
          api_port: number | null
          api_username: string | null
          area: string
          created_at: string
          host: string | null
          id: string
          last_sync_at: string | null
          model: string
          name: string
          online: boolean
          org_id: string
        }
        Insert: {
          allow_self_signed_cert?: boolean
          api_password_encrypted?: string | null
          api_port?: number | null
          api_username?: string | null
          area: string
          created_at?: string
          host?: string | null
          id?: string
          last_sync_at?: string | null
          model: string
          name: string
          online?: boolean
          org_id: string
        }
        Update: {
          allow_self_signed_cert?: boolean
          api_password_encrypted?: string | null
          api_port?: number | null
          api_username?: string | null
          area?: string
          created_at?: string
          host?: string | null
          id?: string
          last_sync_at?: string | null
          model?: string
          name?: string
          online?: boolean
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      superadmin_audit_log: {
        Row: {
          action: string
          admin_email: string
          created_at: string
          detail: string | null
          id: number
          org_id: string | null
        }
        Insert: {
          action: string
          admin_email: string
          created_at?: string
          detail?: string | null
          id?: never
          org_id?: string | null
        }
        Update: {
          action?: string
          admin_email?: string
          created_at?: string
          detail?: string | null
          id?: never
          org_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "superadmin_audit_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "superadmin_audit_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      upgrade_requests: {
        Row: {
          amount_paisa: number
          created_at: string
          id: string
          org_id: string
          payment_reference: string
          requested_plan: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          screenshot_path: string | null
          status: string
        }
        Insert: {
          amount_paisa: number
          created_at?: string
          id?: string
          org_id: string
          payment_reference: string
          requested_plan: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          screenshot_path?: string | null
          status?: string
        }
        Update: {
          amount_paisa?: number
          created_at?: string
          id?: string
          org_id?: string
          payment_reference?: string
          requested_plan?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          screenshot_path?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "upgrade_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upgrade_requests_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
    }
    Views: {
      invoice_balances: {
        Row: {
          amount_paisa: number | null
          balance_paisa: number | null
          client_id: string | null
          due_date: string | null
          invoice_id: string | null
          org_id: string | null
          paid_paisa: number | null
          status: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      public_isp_packages: {
        Row: {
          name: string | null
          org_id: string | null
          package_id: string | null
          price_paisa: number | null
          speed_mbps: number | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "public_isp_pages"
            referencedColumns: ["org_id"]
          },
        ]
      }
      public_isp_pages: {
        Row: {
          city: string | null
          logo_url: string | null
          name: string | null
          org_id: string | null
          routers_online: number | null
          routers_total: number | null
          slug: string | null
          whatsapp_number: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      check_can_invite_staff: { Args: { p_org_id: string }; Returns: undefined }
      check_rate_limit: {
        Args: { p_action: string; p_max?: number; p_window_seconds?: number }
        Returns: undefined
      }
      create_client_with_invoice: {
        Args: {
          p_address: string
          p_billing_day: number
          p_city: string
          p_cnic: string
          p_name: string
          p_onu: string
          p_org_id: string
          p_package_id: string
          p_password_encrypted: string
          p_phone: string
          p_price_paisa: number
          p_router_id: string
          p_speed_mbps: number
          p_username: string
        }
        Returns: string
      }
      create_organization: {
        Args: {
          p_city: string
          p_name: string
          p_owner_cnic?: string
          p_phone: string
        }
        Returns: string
      }
      current_org_role: { Args: { check_org_id: string }; Returns: string }
      generate_monthly_invoices: {
        Args: { p_month: number; p_org_id: string; p_year: number }
        Returns: number
      }
      is_org_member: { Args: { check_org_id: string }; Returns: boolean }
      org_client_limit: { Args: { p_org_id: string }; Returns: number }
      org_plan_status: { Args: { p_org_id: string }; Returns: string }
      record_payment: {
        Args: {
          p_amount_paisa: number
          p_invoice_id: string
          p_method: string
          p_org_id: string
        }
        Returns: {
          client_id: string
          payment_id: string
          reconnected: boolean
        }[]
      }
      set_cron_secret: { Args: { p_secret: string }; Returns: undefined }
      set_org_plan: {
        Args: { p_org_id: string; p_plan: string }
        Returns: undefined
      }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
