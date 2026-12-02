export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Matches the live project (ejeexndyexivsgjqlhuh)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      billing_config: {
        Row: {
          enforce: boolean
          id: boolean
          updated_at: string
        }
        Insert: {
          enforce?: boolean
          id?: boolean
          updated_at?: string
        }
        Update: {
          enforce?: boolean
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          consent_at: string | null;
          consent_updates: boolean;
          created_at: string;
          email: string | null;
          id: string;
          name: string | null;
          org_id: string;
          phone: string | null;
          preferred_channel: Database["public"]["Enums"]["notify_channel"] | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          consent_at?: string | null;
          consent_updates?: boolean;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string | null;
          org_id: string;
          phone?: string | null;
          preferred_channel?: Database["public"]["Enums"]["notify_channel"] | null;
          updated_at?: string;
        };
        Update: {
          consent_at?: string | null;
          consent_updates?: boolean;
          created_at?: string;
          email?: string | null;
          id?: string;
          name?: string | null;
          org_id?: string;
          phone?: string | null;
          preferred_channel?: Database["public"]["Enums"]["notify_channel"] | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customers_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      event_passes: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          expires_at: string | null
          form_id: string
          guest_limit: number | null
          text_limit: number | null
          id: string
          org_id: string
          paid_at: string | null
          status: string
          stripe_payment_intent: string | null
          stripe_session_id: string | null
          tier: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          form_id: string
          guest_limit?: number | null
          text_limit?: number | null
          id?: string
          org_id: string
          paid_at?: string | null
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          tier: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          form_id?: string
          guest_limit?: number | null
          text_limit?: number | null
          id?: string
          org_id?: string
          paid_at?: string | null
          status?: string
          stripe_payment_intent?: string | null
          stripe_session_id?: string | null
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_passes_form_id_org_id_fkey"
            columns: ["form_id", "org_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "event_passes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      files: {
        Row: {
          bucket: string;
          created_at: string;
          form_id: string | null;
          id: string;
          kind: string;
          mime_type: string;
          org_id: string;
          original_name: string | null;
          path: string;
          size_bytes: number;
          submission_id: string | null;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          created_at?: string;
          form_id?: string | null;
          id?: string;
          kind: string;
          mime_type: string;
          org_id: string;
          original_name?: string | null;
          path: string;
          size_bytes: number;
          submission_id?: string | null;
          uploaded_by?: string | null;
        };
        Update: {
          bucket?: string;
          created_at?: string;
          form_id?: string | null;
          id?: string;
          kind?: string;
          mime_type?: string;
          org_id?: string;
          original_name?: string | null;
          path?: string;
          size_bytes?: number;
          submission_id?: string | null;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "files_form_id_org_id_fkey";
            columns: ["form_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "files_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "files_submission_id_org_id_fkey";
            columns: ["submission_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "form_submissions";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "files_uploaded_by_fkey";
            columns: ["uploaded_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      form_fields: {
        Row: {
          config: NonNullable<Json>;
          created_at: string;
          form_id: string;
          help: string;
          id: string;
          label: string;
          options: NonNullable<Json>;
          org_id: string;
          placeholder: string;
          position: number;
          required: boolean;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          config?: NonNullable<Json>;
          created_at?: string;
          form_id: string;
          help?: string;
          id?: string;
          label?: string;
          options?: NonNullable<Json>;
          org_id: string;
          placeholder?: string;
          position: number;
          required?: boolean;
          type: string;
          updated_at?: string;
        };
        Update: {
          config?: NonNullable<Json>;
          created_at?: string;
          form_id?: string;
          help?: string;
          id?: string;
          label?: string;
          options?: NonNullable<Json>;
          org_id?: string;
          placeholder?: string;
          position?: number;
          required?: boolean;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "form_fields_form_id_org_id_fkey";
            columns: ["form_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id", "org_id"];
          },
        ];
      };
      form_submissions: {
        Row: {
          answers: NonNullable<Json>;
          consent: boolean;
          created_at: string;
          customer_id: string | null;
          form_id: string;
          form_version: number;
          id: string;
          org_id: string;
          source_ip_hash: string | null;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          answers: NonNullable<Json>;
          consent?: boolean;
          created_at?: string;
          customer_id?: string | null;
          form_id: string;
          form_version: number;
          id?: string;
          org_id: string;
          source_ip_hash?: string | null;
          user_agent?: string | null;
        };
        Update: {
          answers?: NonNullable<Json>;
          consent?: boolean;
          created_at?: string;
          customer_id?: string | null;
          form_id?: string;
          form_version?: number;
          id?: string;
          org_id?: string;
          source_ip_hash?: string | null;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "form_submissions_customer_id_org_id_fkey";
            columns: ["customer_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "form_submissions_form_id_org_id_fkey";
            columns: ["form_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id", "org_id"];
          },
        ];
      };
      forms: {
        Row: {
          created_at: string;
          created_by: string | null;
          design: NonNullable<Json>;
          event_date: string | null;
          id: string;
          intro: string | null;
          org_id: string;
          published_at: string | null;
          published_config: Json | null;
          published_version: number;
          settings: NonNullable<Json>;
          slug: string;
          status: Database["public"]["Enums"]["form_status"];
          submit_label: string;
          thanks: string | null;
          title: string;
          updated_at: string;
          venue: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          design?: NonNullable<Json>;
          event_date?: string | null;
          id?: string;
          intro?: string | null;
          org_id: string;
          published_at?: string | null;
          published_config?: Json | null;
          published_version?: number;
          settings?: NonNullable<Json>;
          slug: string;
          status?: Database["public"]["Enums"]["form_status"];
          submit_label?: string;
          thanks?: string | null;
          title: string;
          updated_at?: string;
          venue?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          design?: NonNullable<Json>;
          event_date?: string | null;
          id?: string;
          intro?: string | null;
          org_id?: string;
          published_at?: string | null;
          published_config?: Json | null;
          published_version?: number;
          settings?: NonNullable<Json>;
          slug?: string;
          status?: Database["public"]["Enums"]["form_status"];
          submit_label?: string;
          thanks?: string | null;
          title?: string;
          updated_at?: string;
          venue?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "forms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "forms_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      job_events: {
        Row: {
          actor_id: string | null;
          body: string | null;
          created_at: string;
          data: NonNullable<Json>;
          from_stage_id: string | null;
          id: string;
          idempotency_key: string | null;
          job_id: string;
          org_id: string;
          to_stage_id: string | null;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          body?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          from_stage_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          job_id: string;
          org_id: string;
          to_stage_id?: string | null;
          type: string;
        };
        Update: {
          actor_id?: string | null;
          body?: string | null;
          created_at?: string;
          data?: NonNullable<Json>;
          from_stage_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          job_id?: string;
          org_id?: string;
          to_stage_id?: string | null;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "job_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "job_events_job_id_org_id_fkey";
            columns: ["job_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id", "org_id"];
          },
        ];
      };
      jobs: {
        Row: {
          assignee_id: string | null;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          due_date: string | null;
          form_id: string | null;
          id: string;
          number: number;
          org_id: string;
          priority: number;
          stage_id: string;
          submission_id: string | null;
          summary: string | null;
          title: string;
          tracking_token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assignee_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          due_date?: string | null;
          form_id?: string | null;
          id?: string;
          number: number;
          org_id: string;
          priority?: number;
          stage_id: string;
          submission_id?: string | null;
          summary?: string | null;
          title: string;
          tracking_token?: string;
          updated_at?: string;
        };
        Update: {
          assignee_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          due_date?: string | null;
          form_id?: string | null;
          id?: string;
          number?: number;
          org_id?: string;
          priority?: number;
          stage_id?: string;
          submission_id?: string | null;
          summary?: string | null;
          title?: string;
          tracking_token?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "jobs_customer_id_org_id_fkey";
            columns: ["customer_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "jobs_form_id_org_id_fkey";
            columns: ["form_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "forms";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "jobs_org_id_assignee_id_fkey";
            columns: ["org_id", "assignee_id"];
            isOneToOne: false;
            referencedRelation: "organization_members";
            referencedColumns: ["org_id", "user_id"];
          },
          {
            foreignKeyName: "jobs_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "jobs_stage_id_org_id_fkey";
            columns: ["stage_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "workflow_stages";
            referencedColumns: ["id", "org_id"];
          },
          {
            foreignKeyName: "jobs_submission_id_org_id_fkey";
            columns: ["submission_id", "org_id"];
            isOneToOne: false;
            referencedRelation: "form_submissions";
            referencedColumns: ["id", "org_id"];
          },
        ];
      };
      member_alerts: {
        Row: { org_id: string; user_id: string; new_order_email: boolean; updated_at: string };
        Insert: { org_id: string; user_id: string; new_order_email?: boolean; updated_at?: string };
        Update: { org_id?: string; user_id?: string; new_order_email?: boolean; updated_at?: string };
        Relationships: [];
      };
      messages: {
        Row: {
          attempts: number; body: string | null; channel: Database["public"]["Enums"]["notify_channel"]; created_at: string; created_by: string | null;
          customer_id: string | null; error_code: string | null; error_message: string | null; id: string; idempotency_key: string | null;
          job_id: string | null; kind: string; org_id: string; provider_sid: string | null; rsvp_id: string | null; sent_at: string | null; skip_reason: string | null;
          stage_id: string | null; status: string; subject: string | null; template: string | null; to_address: string | null; updated_at: string;
        };
        Insert: {
          attempts?: number; body?: string | null; channel?: Database["public"]["Enums"]["notify_channel"]; created_at?: string; created_by?: string | null;
          customer_id?: string | null; error_code?: string | null; error_message?: string | null; id?: string; idempotency_key?: string | null;
          job_id?: string | null; kind?: string; org_id: string; provider_sid?: string | null; rsvp_id?: string | null; sent_at?: string | null; skip_reason?: string | null;
          stage_id?: string | null; status?: string; subject?: string | null; template?: string | null; to_address?: string | null; updated_at?: string;
        };
        Update: {
          attempts?: number; body?: string | null; channel?: Database["public"]["Enums"]["notify_channel"]; created_at?: string; created_by?: string | null;
          customer_id?: string | null; error_code?: string | null; error_message?: string | null; id?: string; idempotency_key?: string | null;
          job_id?: string | null; kind?: string; org_id?: string; provider_sid?: string | null; rsvp_id?: string | null; sent_at?: string | null; skip_reason?: string | null;
          stage_id?: string | null; status?: string; subject?: string | null; template?: string | null; to_address?: string | null; updated_at?: string;
        };
        Relationships: [
          { foreignKeyName: "messages_customer_id_org_id_fkey"; columns: ["customer_id", "org_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "messages_job_id_org_id_fkey"; columns: ["job_id", "org_id"]; isOneToOne: false; referencedRelation: "jobs"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "messages_org_id_fkey"; columns: ["org_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
          { foreignKeyName: "messages_stage_id_org_id_fkey"; columns: ["stage_id", "org_id"]; isOneToOne: false; referencedRelation: "workflow_stages"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "messages_rsvp_fk"; columns: ["rsvp_id", "org_id"]; isOneToOne: false; referencedRelation: "rsvps"; referencedColumns: ["id", "org_id"] },
        ];
      };
      org_billing: {
        Row: {
          payments_allowed: boolean
          billing_interval: string
          last_payment_error: string | null
          last_payment_failed_at: string | null
          pending_change_at: string | null
          pending_interval: string | null
          pending_plan: string | null
          cancel_at_period_end: boolean
          comped: boolean
          free_plan: boolean
          current_period_end: string | null
          had_trial: boolean
          org_id: string
          plan: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_end: string | null
          updated_at: string
        }
        Insert: {
          payments_allowed?: boolean
          billing_interval?: string
          last_payment_error?: string | null
          last_payment_failed_at?: string | null
          pending_change_at?: string | null
          pending_interval?: string | null
          pending_plan?: string | null
          cancel_at_period_end?: boolean
          comped?: boolean
          free_plan?: boolean
          current_period_end?: string | null
          had_trial?: boolean
          org_id: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
        }
        Update: {
          payments_allowed?: boolean
          billing_interval?: string
          last_payment_error?: string | null
          last_payment_failed_at?: string | null
          pending_change_at?: string | null
          pending_interval?: string | null
          pending_plan?: string | null
          cancel_at_period_end?: boolean
          comped?: boolean
          free_plan?: boolean
          current_period_end?: string | null
          had_trial?: boolean
          org_id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_end?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_billing_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rsvps: {
        Row: {
          checked_in_at: string | null; created_at: string; customer_id: string | null; email: string | null; form_id: string; id: string; name: string | null;
          org_id: string; party_size: number; phone: string | null; responded_at: string; status: Database["public"]["Enums"]["rsvp_status"];
          submission_id: string | null; token: string; updated_at: string; waitlisted: boolean; sms_consent: boolean; sms_consent_at: string | null;
        };
        Insert: {
          checked_in_at?: string | null; created_at?: string; customer_id?: string | null; email?: string | null; form_id: string; id?: string; name?: string | null;
          org_id: string; party_size: number; phone?: string | null; responded_at?: string; status: Database["public"]["Enums"]["rsvp_status"];
          submission_id?: string | null; token?: string; updated_at?: string; waitlisted?: boolean; sms_consent?: boolean; sms_consent_at?: string | null;
        };
        Update: {
          checked_in_at?: string | null; created_at?: string; customer_id?: string | null; email?: string | null; form_id?: string; id?: string; name?: string | null;
          org_id?: string; party_size?: number; phone?: string | null; responded_at?: string; status?: Database["public"]["Enums"]["rsvp_status"];
          submission_id?: string | null; token?: string; updated_at?: string; waitlisted?: boolean; sms_consent?: boolean; sms_consent_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: "rsvps_form_id_org_id_fkey"; columns: ["form_id", "org_id"]; isOneToOne: false; referencedRelation: "forms"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "rsvps_customer_id_org_id_fkey"; columns: ["customer_id", "org_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "rsvps_org_id_fkey"; columns: ["org_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ];
      };
      payment_accounts: {
        Row: {
          account_id: string
          charges_enabled: boolean
          connected_at: string
          connected_by: string | null
          details_submitted: boolean
          display_name: string | null
          livemode: boolean
          location_id: string | null
          org_id: string
          payouts_enabled: boolean
          provider: string
          requirements: string[]
          status: string
          updated_at: string
        }
        Insert: {
          account_id: string
          charges_enabled?: boolean
          connected_at?: string
          connected_by?: string | null
          details_submitted?: boolean
          display_name?: string | null
          livemode?: boolean
          location_id?: string | null
          org_id: string
          payouts_enabled?: boolean
          provider: string
          requirements?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          charges_enabled?: boolean
          connected_at?: string
          connected_by?: string | null
          details_submitted?: boolean
          display_name?: string | null
          livemode?: boolean
          location_id?: string | null
          org_id?: string
          payouts_enabled?: boolean
          provider?: string
          requirements?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      paid_orders: {
        Row: {
          id: string
          org_id: string
          form_id: string
          form_version: number
          status: string
          provider: string
          account_id: string
          currency: string
          subtotal_cents: number
          fee_cents: number
          total_cents: number
          fee_payer: string
          lines: Json
          answers: Json
          customer: Json
          consent: boolean
          title: string
          summary: string | null
          files: Json
          source_ip_hash: string | null
          user_agent: string | null
          client_key: string | null
          checkout_id: string | null
          checkout_url: string | null
          payment_ref: string | null
          hold_expires_at: string
          submission_id: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          org_id: string
          form_id: string
          form_version: number
          status?: string
          provider: string
          account_id: string
          currency?: string
          subtotal_cents: number
          fee_cents: number
          total_cents: number
          fee_payer: string
          lines: Json
          answers: Json
          customer?: Json
          consent?: boolean
          title: string
          summary?: string | null
          files?: Json
          source_ip_hash?: string | null
          user_agent?: string | null
          client_key?: string | null
          checkout_id?: string | null
          checkout_url?: string | null
          payment_ref?: string | null
          hold_expires_at: string
          submission_id?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          form_id?: string
          form_version?: number
          status?: string
          provider?: string
          account_id?: string
          currency?: string
          subtotal_cents?: number
          fee_cents?: number
          total_cents?: number
          fee_payer?: string
          lines?: Json
          answers?: Json
          customer?: Json
          consent?: boolean
          title?: string
          summary?: string | null
          files?: Json
          source_ip_hash?: string | null
          user_agent?: string | null
          client_key?: string | null
          checkout_id?: string | null
          checkout_url?: string | null
          payment_ref?: string | null
          hold_expires_at?: string
          submission_id?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          { foreignKeyName: "paid_orders_form_id_org_id_fkey"; columns: ["form_id", "org_id"]; isOneToOne: false; referencedRelation: "forms"; referencedColumns: ["id", "org_id"] },
          { foreignKeyName: "paid_orders_org_id_fkey"; columns: ["org_id"]; isOneToOne: false; referencedRelation: "organizations"; referencedColumns: ["id"] },
        ]
      }
      terms_acceptances: {
        Row: { id: number; user_id: string; org_id: string | null; version: string; context: string; ip_hash: string | null; accepted_at: string }
        Insert: { id?: never; user_id: string; org_id?: string | null; version: string; context: string; ip_hash?: string | null; accepted_at?: string }
        Update: { user_id?: string; org_id?: string | null; version?: string; context?: string; ip_hash?: string | null; accepted_at?: string }
        Relationships: []
      }
      security_events: {
        Row: { id: number; kind: string; ip_hash: string | null; email_hash: string | null; org_id: string | null; detail: string | null; created_at: string }
        Insert: { id?: never; kind: string; ip_hash?: string | null; email_hash?: string | null; org_id?: string | null; detail?: string | null; created_at?: string }
        Update: { kind?: string; ip_hash?: string | null; email_hash?: string | null; org_id?: string | null; detail?: string | null; created_at?: string }
        Relationships: []
      }
      payment_oauth_states: {
        Row: {
          expires_at: string
          org_id: string
          provider: string
          state_hash: string
          user_id: string
        }
        Insert: {
          expires_at?: string
          org_id: string
          provider: string
          state_hash: string
          user_id: string
        }
        Update: {
          expires_at?: string
          org_id?: string
          provider?: string
          state_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_secrets: {
        Row: {
          access_token_enc: string
          expires_at: string | null
          org_id: string
          provider: string
          refresh_token_enc: string | null
          updated_at: string
        }
        Insert: {
          access_token_enc: string
          expires_at?: string | null
          org_id: string
          provider: string
          refresh_token_enc?: string | null
          updated_at?: string
        }
        Update: {
          access_token_enc?: string
          expires_at?: string | null
          org_id?: string
          provider?: string
          refresh_token_enc?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          id: string
          org_id: string
          form_id: string
          name: string
          email: string | null
          party_max: number
          token: string
          rsvp_id: string | null
          sent_at: string | null
          last_sent_at: string | null
          send_count: number
          opened_at: string | null
          email_opt_out: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          org_id: string
          form_id: string
          name: string
          email?: string | null
          party_max?: number
          token?: string
          rsvp_id?: string | null
          sent_at?: string | null
          last_sent_at?: string | null
          send_count?: number
          opened_at?: string | null
          email_opt_out?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          org_id?: string
          form_id?: string
          name?: string
          email?: string | null
          party_max?: number
          token?: string
          rsvp_id?: string | null
          sent_at?: string | null
          last_sent_at?: string | null
          send_count?: number
          opened_at?: string | null
          email_opt_out?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_rsvp_id_org_id_fkey"
            columns: ["rsvp_id", "org_id"]
            isOneToOne: true
            referencedRelation: "rsvps"
            referencedColumns: ["id", "org_id"]
          },
          {
            foreignKeyName: "invitations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_form_id_org_id_fkey"
            columns: ["form_id", "org_id"]
            isOneToOne: false
            referencedRelation: "forms"
            referencedColumns: ["id", "org_id"]
          },
        ]
      }
      organization_invitations: {
        Row: {
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          org_id: string;
          role: Database["public"]["Enums"]["org_role"];
          token_hash: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          org_id: string;
          role?: Database["public"]["Enums"]["org_role"];
          token_hash: string;
        };
        Update: {
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          org_id?: string;
          role?: Database["public"]["Enums"]["org_role"];
          token_hash?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_invitations_accepted_by_fkey";
            columns: ["accepted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_invitations_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_invitations_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      organization_members: {
        Row: {
          created_at: string;
          org_id: string;
          role: Database["public"]["Enums"]["org_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          org_id: string;
          role?: Database["public"]["Enums"]["org_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          org_id?: string;
          role?: Database["public"]["Enums"]["org_role"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "organization_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      organizations: {
        Row: {
          brand: NonNullable<Json>;
          country: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          id: string;
          name: string;
          next_job_number: number;
          slug: string;
          texting_enabled: boolean;
          email_enabled: boolean;
          reply_to_email: string | null;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          brand?: NonNullable<Json>;
          country?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          id?: string;
          name: string;
          next_job_number?: number;
          slug: string;
          texting_enabled?: boolean;
          email_enabled?: boolean;
          reply_to_email?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          brand?: NonNullable<Json>;
          country?: string;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          id?: string;
          name?: string;
          next_job_number?: number;
          slug?: string;
          texting_enabled?: boolean;
          email_enabled?: boolean;
          reply_to_email?: string | null;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string | null;
          full_name: string | null
          avatar_path: string | null;
          id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null
          avatar_path?: string | null;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          full_name?: string | null
          avatar_path?: string | null;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          id: string
          received_at: string
          type: string
        }
        Insert: {
          id: string
          received_at?: string
          type: string
        }
        Update: {
          id?: string
          received_at?: string
          type?: string
        }
        Relationships: []
      }
      workflow_stages: {
        Row: {
          color: string;
          created_at: string;
          id: string;
          is_final: boolean;
          message_template: string | null;
          name: string;
          notify_customer: boolean;
          org_id: string;
          position: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          color?: string;
          created_at?: string;
          id?: string;
          is_final?: boolean;
          message_template?: string | null;
          name: string;
          notify_customer?: boolean;
          org_id: string;
          position: number;
          updated_at?: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          id?: string;
          is_final?: boolean;
          message_template?: string | null;
          name?: string;
          notify_customer?: boolean;
          org_id?: string;
          position?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "workflow_stages_org_id_fkey";
            columns: ["org_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: string };
      billing_enforced: { Args: never; Returns: boolean }
      billing_overview: { Args: { p_org: string }; Returns: Json }
      create_invitation: {
        Args: { p_email: string; p_org: string; p_role?: Database["public"]["Enums"]["org_role"] };
        Returns: string;
      };
      create_organization: {
        Args: { p_name: string; p_slug: string };
        Returns: {
          brand: NonNullable<Json>;
          country: string;
          created_at: string;
          created_by: string | null;
          currency: string;
          id: string;
          name: string;
          next_job_number: number;
          slug: string;
          timezone: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "organizations";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      effective_plan: { Args: { p_org: string }; Returns: string }
      get_invitation: {
        Args: { p_token: string };
        Returns: {
          accepted: boolean;
          email: string;
          email_matches: boolean;
          expires_at: string;
          org_name: string;
          org_slug: string;
          role: Database["public"]["Enums"]["org_role"];
        }[];
      };
      get_job_tracking: { Args: { p_token: string }; Returns: Json };
      get_public_form: { Args: { p_form_slug: string; p_org_slug: string }; Returns: Json };
      has_org_role: {
        Args: { p_org: string; p_roles: Database["public"]["Enums"]["org_role"][] };
        Returns: boolean;
      };
      is_org_member: { Args: { p_org: string }; Returns: boolean };
      plan_limits: { Args: { p_plan: string }; Returns: Json }
      publish_form: { Args: { p_form: string }; Returns: number };
      submit_form: {
        Args: {
          p_submission: string; p_form: string; p_version: number; p_answers: Json; p_customer: Json; p_consent: boolean;
          p_title: string; p_summary: string; p_files: Json; p_ip_hash: string; p_user_agent: string; p_client_key: string;
        };
        Returns: Json;
      };
      stop_updates: { Args: { p_token: string }; Returns: boolean };
      submit_rsvp: {
        Args: {
          p_submission: string; p_form: string; p_version: number; p_answers: Json; p_customer: Json; p_status: string; p_party: number;
          p_files: Json; p_ip_hash: string; p_user_agent: string; p_client_key: string;
        };
        Returns: Json;
      };
      texts_left: { Args: { p_org: string }; Returns: number }
      texts_left_for: { Args: { p_org: string; p_form: string | null }; Returns: number | null }
      update_rsvp: { Args: { p_token: string; p_status: string; p_party: number }; Returns: Json };
      queue_rsvp_reminders: { Args: Record<PropertyKey, never>; Returns: string[] };
      reorder_stages: { Args: { p_org: string; p_order: string[] }; Returns: undefined };
      save_form_draft: { Args: { p_data: Json; p_fields: Json; p_form: string }; Returns: string };
      seed_default_stages: { Args: { p_org: string }; Returns: undefined };
      payments_ready: { Args: { p_org: string }; Returns: boolean };
      start_checkout: {
        Args: {
          p_order: string; p_form: string; p_version: number; p_answers: Json; p_customer: Json; p_consent: boolean; p_title: string; p_summary: string;
          p_files: Json; p_ip_hash: string; p_user_agent: string; p_client_key: string; p_lines: Json; p_subtotal: number; p_fee: number; p_total: number;
          p_fee_payer: string; p_hold_minutes: number;
        };
        Returns: Json;
      };
      confirm_paid_order: { Args: { p_order: string; p_amount: number; p_currency: string; p_account: string; p_payment_ref: string }; Returns: Json };
      tickets_left: { Args: { p_form: string }; Returns: Json };
      rate_limit_take: { Args: { p_key: string; p_max: number; p_window_seconds: number }; Returns: boolean };
      sensitive_field_label: { Args: { p_label: string }; Returns: boolean };
      storage_org_id: { Args: { p_name: string }; Returns: string };
    };
    Enums: {
      form_status: "draft" | "live" | "closed";
      notify_channel: "sms" | "whatsapp" | "email";
      org_role: "owner" | "admin" | "member";
      rsvp_status: "yes" | "no" | "maybe";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      form_status: ["draft", "live", "closed"],
      notify_channel: ["sms", "whatsapp", "email"],
      org_role: ["owner", "admin", "member"],
      rsvp_status: ["yes", "no", "maybe"],
    },
  },
} as const;
