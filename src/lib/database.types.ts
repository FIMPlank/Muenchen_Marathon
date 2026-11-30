// Hand-written to match supabase/migrations (same shape as `supabase gen types typescript`).
// Regenerate once the project exists:
//   npx supabase gen types typescript --project-id <ref> --schema marathon > src/lib/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '13.0.5'
  }
  marathon: {
    Tables: {
      checklist_entries: {
        Row: {
          edition: string
          created_at: string
          id: string
          kind: string
          label: string | null
          stop_id: number | null
          user_id: string
        }
        Insert: {
          edition?: string
          created_at?: string
          id?: string
          kind: string
          label?: string | null
          stop_id?: number | null
          user_id?: string
        }
        Update: {
          edition?: string
          created_at?: string
          id?: string
          kind?: string
          label?: string | null
          stop_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'checklist_entries_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'stops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'checklist_entries_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      locations: {
        Row: {
          accuracy: number | null
          lat: number
          lng: number
          regroup_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          accuracy?: number | null
          lat: number
          lng: number
          regroup_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          accuracy?: number | null
          lat?: number
          lng?: number
          regroup_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'locations_user_id_fkey'
            columns: ['user_id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      dares: {
        Row: {
          edition: string
          created_at: string
          done_at: string | null
          from_user: string
          id: string
          text: string
          to_user: string
        }
        Insert: {
          edition?: string
          created_at?: string
          done_at?: string | null
          from_user?: string
          id?: string
          text: string
          to_user: string
        }
        Update: {
          edition?: string
          created_at?: string
          done_at?: string | null
          from_user?: string
          id?: string
          text?: string
          to_user?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dares_from_user_fkey'
            columns: ['from_user']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'dares_to_user_fkey'
            columns: ['to_user']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      photos: {
        Row: {
          edition: string
          caption: string | null
          created_at: string
          height: number | null
          id: string
          stop_id: number | null
          storage_path: string
          user_id: string
          width: number | null
        }
        Insert: {
          edition?: string
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          stop_id?: number | null
          storage_path: string
          user_id?: string
          width?: number | null
        }
        Update: {
          edition?: string
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          stop_id?: number | null
          storage_path?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'photos_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'stops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'photos_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      settings: {
        Row: { id: number; edition: string }
        Insert: { id?: number; edition?: string }
        Update: { id?: number; edition?: string }
        Relationships: []
      }
      profiles: {
        Row: {
          color: string
          created_at: string
          display_name: string
          emoji: string
          id: string
        }
        Insert: {
          color?: string
          created_at?: string
          display_name: string
          emoji?: string
          id: string
        }
        Update: {
          color?: string
          created_at?: string
          display_name?: string
          emoji?: string
          id?: string
        }
        Relationships: []
      }
      stops: {
        Row: {
          edition: string
          id: number
          lat: number
          lng: number
          name: string
          order: number
          radius_m: number
          subtitle: string | null
        }
        Insert: {
          edition?: string
          id: number
          lat: number
          lng: number
          name: string
          order: number
          radius_m?: number
          subtitle?: string | null
        }
        Update: {
          edition?: string
          id?: number
          lat?: number
          lng?: number
          name?: string
          order?: number
          radius_m?: number
          subtitle?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_upsert_stop: {
        Args: { p_id: number | null; p_name: string; p_subtitle: string | null; p_lat: number; p_lng: number; p_radius: number }
        Returns: {
          edition: string
          id: number
          lat: number
          lng: number
          name: string
          order: number
          radius_m: number
          subtitle: string | null
        }
      }
      admin_delete_stop: { Args: { p_id: number }; Returns: undefined }
      admin_reorder_stops: { Args: { p_ids: number[] }; Returns: undefined }
      admin_set_edition: { Args: { p: string }; Returns: undefined }
      admin_set_group_code: { Args: { p_edition: string; p_code: string }; Returns: undefined }
      admin_get_group_codes: { Args: never; Returns: Json }
      admin_delete_member: { Args: { p_user: string }; Returns: undefined }
      complete_dare: {
        Args: { p_id: string }
        Returns: { created_at: string; done_at: string | null; edition: string; from_user: string; id: string; text: string; to_user: string }
      }
      is_member: { Args: never; Returns: boolean }
      join_group: {
        Args: { p_code: string; p_color?: string; p_display_name: string; p_emoji?: string }
        Returns: {
          color: string
          created_at: string
          display_name: string
          emoji: string
          id: string
        }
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

type PublicSchema = Database['marathon']
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
