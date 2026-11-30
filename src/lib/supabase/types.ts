export type UserRole = "proctor" | "psychiatrist" | "agency_admin";

export type OfficerStatus =
  | "scheduled"
  | "in_progress"
  | "awaiting_review"
  | "certified_fit"
  | "referred";

export type SessionStatus =
  | "pending"
  | "in_progress"
  | "awaiting_review"
  | "determined"
  | "expired"
  | "locked";

export type DeterminationOutcome = "fit" | "referred";
export type MediaKind = "photo" | "voice";

export interface Database {
  public: {
    Tables: {
      agencies: {
        Row: {
          id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      centers: {
        Row: {
          id: string;
          name: string;
          state: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          state: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          state?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      workstations: {
        Row: {
          id: string;
          center_id: string;
          label: string;
          station_token_hash: string | null;
          status: string;
          updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          center_id: string;
          label: string;
          station_token_hash?: string | null;
          status?: string;
          updated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          center_id?: string;
          label?: string;
          station_token_hash?: string | null;
          status?: string;
          updated_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: UserRole;
          agency_id: string | null;
          center_id: string | null;
          mdcn_number: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role: UserRole;
          agency_id?: string | null;
          center_id?: string | null;
          mdcn_number?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          role?: UserRole;
          agency_id?: string | null;
          center_id?: string | null;
          mdcn_number?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      officers: {
        Row: {
          id: string;
          agency_id: string;
          full_name: string;
          rank: string;
          service_no: string;
          unit: string;
          center_id: string | null;
          scheduled_at: string | null;
          status: OfficerStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          agency_id: string;
          full_name: string;
          rank: string;
          service_no: string;
          unit: string;
          center_id?: string | null;
          scheduled_at?: string | null;
          status?: OfficerStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          agency_id?: string;
          full_name?: string;
          rank?: string;
          service_no?: string;
          unit?: string;
          center_id?: string | null;
          scheduled_at?: string | null;
          status?: OfficerStatus;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assessment_sessions: {
        Row: {
          id: string;
          officer_id: string;
          workstation_id: string | null;
          proctor_id: string | null;
          pin_hash: string;
          pin_expires_at: string;
          pin_used_at: string | null;
          pin_attempts: number;
          started_at: string | null;
          submitted_at: string | null;
          last_activity_at: string;
          status: SessionStatus;
          station_token_hash: string | null;
          consented_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          officer_id: string;
          workstation_id?: string | null;
          proctor_id?: string | null;
          pin_hash: string;
          pin_expires_at: string;
          pin_used_at?: string | null;
          pin_attempts?: number;
          started_at?: string | null;
          submitted_at?: string | null;
          last_activity_at?: string;
          status?: SessionStatus;
          station_token_hash?: string | null;
          consented_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          officer_id?: string;
          workstation_id?: string | null;
          proctor_id?: string | null;
          pin_hash?: string;
          pin_expires_at?: string;
          pin_used_at?: string | null;
          pin_attempts?: number;
          started_at?: string | null;
          submitted_at?: string | null;
          last_activity_at?: string;
          status?: SessionStatus;
          station_token_hash?: string | null;
          consented_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      responses: {
        Row: {
          id: string;
          session_id: string;
          question_id: number;
          answer: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          question_id: number;
          answer: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          question_id?: number;
          answer?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      media: {
        Row: {
          id: string;
          session_id: string;
          kind: MediaKind;
          storage_path: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          kind: MediaKind;
          storage_path: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          kind?: MediaKind;
          storage_path?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      determinations: {
        Row: {
          id: string;
          session_id: string;
          officer_id: string;
          psychiatrist_id: string | null;
          outcome: DeterminationOutcome;
          notes: string;
          limitations: string | null;
          issued_at: string;
          due_at: string;
          certificate_no: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          officer_id: string;
          psychiatrist_id?: string | null;
          outcome: DeterminationOutcome;
          notes: string;
          limitations?: string | null;
          issued_at?: string;
          due_at: string;
          certificate_no: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          officer_id?: string;
          psychiatrist_id?: string | null;
          outcome?: DeterminationOutcome;
          notes?: string;
          limitations?: string | null;
          issued_at?: string;
          due_at?: string;
          certificate_no?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity: string;
          entity_id: string;
          metadata: Record<string, any>;
          ip: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          entity: string;
          entity_id: string;
          metadata?: Record<string, any>;
          ip?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      auth_rate_limits: {
        Row: {
          id: string;
          email: string;
          ip: string | null;
          failed_attempts: number;
          locked_until: string | null;
          last_attempt_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          ip?: string | null;
          failed_attempts?: number;
          locked_until?: string | null;
          last_attempt_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          ip?: string | null;
          failed_attempts?: number;
          locked_until?: string | null;
          last_attempt_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      rate_limit_hit: {
        Args: { p_bucket: string; p_key: string; p_max_hits: number; p_window_seconds: number };
        Returns: boolean;
      };
      app_role: {
        Args: Record<string, never>;
        Returns: UserRole;
      };
      current_center_id: {
        Args: Record<string, never>;
        Returns: string;
      };
      current_agency_id: {
        Args: Record<string, never>;
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
