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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      ad_banners: {
        Row: {
          ativo: boolean
          codigo_html_desktop: string
          codigo_html_mobile: string
          created_at: string
          id: string
          image_desktop_url: string | null
          image_mobile_url: string | null
          link_url: string | null
          nome_interno: string
          peso_sorteio: number
          placement: Database["public"]["Enums"]["ad_placement"]
          plano: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio: Database["public"]["Enums"]["ad_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_html_desktop: string
          codigo_html_mobile: string
          created_at?: string
          id?: string
          image_desktop_url?: string | null
          image_mobile_url?: string | null
          link_url?: string | null
          nome_interno: string
          peso_sorteio?: number
          placement?: Database["public"]["Enums"]["ad_placement"]
          plano?: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio?: Database["public"]["Enums"]["ad_tipo"]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo_html_desktop?: string
          codigo_html_mobile?: string
          created_at?: string
          id?: string
          image_desktop_url?: string | null
          image_mobile_url?: string | null
          link_url?: string | null
          nome_interno?: string
          peso_sorteio?: number
          placement?: Database["public"]["Enums"]["ad_placement"]
          plano?: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio?: Database["public"]["Enums"]["ad_tipo"]
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_accounts: {
        Row: {
          block_reason: string | null
          coins: number
          created_at: string
          credits_pool_pending: number
          dantes_pool_pending: number
          instant_retention: boolean
          is_blocked: boolean
          referral_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          block_reason?: string | null
          coins?: number
          created_at?: string
          credits_pool_pending?: number
          dantes_pool_pending?: number
          instant_retention?: boolean
          is_blocked?: boolean
          referral_code: string
          user_id: string
        }
        Update: {
          block_reason?: string | null
          coins?: number
          created_at?: string
          credits_pool_pending?: number
          dantes_pool_pending?: number
          instant_retention?: boolean
          is_blocked?: boolean
          referral_code?: string
          user_id?: string
        }
        Relationships: []
      }
      affiliate_custom_rules: {
        Row: {
          ambassador_id: string
          coins_per_brl: number | null
          commission_percent: number | null
          created_at: string
          credits_coins_per: number | null
          credits_threshold: number | null
          dantes_coins_per: number | null
          dantes_threshold: number | null
          discount_percent: number | null
          id: string
          plan_coins_override: Json | null
          sales_only: boolean
          signup_coins: number | null
          visit_batch_coins: number | null
          visit_batch_size: number | null
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          coins_per_brl?: number | null
          commission_percent?: number | null
          created_at?: string
          credits_coins_per?: number | null
          credits_threshold?: number | null
          dantes_coins_per?: number | null
          dantes_threshold?: number | null
          discount_percent?: number | null
          id?: string
          plan_coins_override?: Json | null
          sales_only?: boolean
          signup_coins?: number | null
          visit_batch_coins?: number | null
          visit_batch_size?: number | null
        }
        Update: {
          ambassador_id?: string
          coins_per_brl?: number | null
          commission_percent?: number | null
          created_at?: string
          credits_coins_per?: number | null
          credits_threshold?: number | null
          dantes_coins_per?: number | null
          dantes_threshold?: number | null
          discount_percent?: number | null
          id?: string
          plan_coins_override?: Json | null
          sales_only?: boolean
          signup_coins?: number | null
          visit_batch_coins?: number | null
          visit_batch_size?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_custom_rules_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: true
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_earnings: {
        Row: {
          ambassador_id: string
          amount: number
          created_at: string
          id: string
          source_description: string
          source_type: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          amount: number
          created_at?: string
          id?: string
          source_description?: string
          source_type: string
        }
        Update: {
          ambassador_id?: string
          amount?: number
          created_at?: string
          id?: string
          source_description?: string
          source_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_earnings_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_notifications: {
        Row: {
          ambassador_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_notifications_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_redemptions: {
        Row: {
          admin_note: string | null
          ambassador_id: string
          coins_cost: number
          created_at: string
          dantes_amount: number | null
          id: string
          item_name: string
          pix_key: string | null
          pix_key_type: string | null
          redemption_type: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          ambassador_id: string
          coins_cost: number
          created_at?: string
          dantes_amount?: number | null
          id?: string
          item_name?: string
          pix_key?: string | null
          pix_key_type?: string | null
          redemption_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          ambassador_id?: string
          coins_cost?: number
          created_at?: string
          dantes_amount?: number | null
          id?: string
          item_name?: string
          pix_key?: string | null
          pix_key_type?: string | null
          redemption_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_redemptions_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_referrals: {
        Row: {
          ambassador_id: string
          created_at: string
          credits_pending: number
          id: string
          is_manual: boolean
          referred_id: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          credits_pending?: number
          id?: string
          is_manual?: boolean
          referred_id: string
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          credits_pending?: number
          id?: string
          is_manual?: boolean
          referred_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_referrals_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_scratch_cards: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          multiplier: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          multiplier?: number
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          multiplier?: number
        }
        Relationships: []
      }
      affiliate_scratch_grants: {
        Row: {
          admin_id: string | null
          ambassador_id: string
          created_at: string
          extra_tickets: number
          id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          ambassador_id: string
          created_at?: string
          extra_tickets: number
          id?: string
          note?: string | null
        }
        Update: {
          admin_id?: string | null
          ambassador_id?: string
          created_at?: string
          extra_tickets?: number
          id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_scratch_grants_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      affiliate_shop_items: {
        Row: {
          coins_cost: number
          created_at: string
          dantes_amount: number | null
          description: string
          id: string
          is_active: boolean
          name: string
          redemption_type: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          coins_cost: number
          created_at?: string
          dantes_amount?: number | null
          description?: string
          id?: string
          is_active?: boolean
          name: string
          redemption_type: string
          sort_order?: number
        }
        Update: {
          coins_cost?: number
          created_at?: string
          dantes_amount?: number | null
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          redemption_type?: string
          sort_order?: number
        }
        Relationships: []
      }
      affiliate_user_scratch_cards: {
        Row: {
          ambassador_id: string
          card_id: string
          code: string
          coins_paid: number
          expires_at: string
          id: string
          multiplier: number
          obtained_by: string
          revealed_at: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          card_id: string
          code: string
          coins_paid?: number
          expires_at: string
          id?: string
          multiplier: number
          obtained_by: string
          revealed_at?: string
        }
        Update: {
          ambassador_id?: string
          card_id?: string
          code?: string
          coins_paid?: number
          expires_at?: string
          id?: string
          multiplier?: number
          obtained_by?: string
          revealed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_user_scratch_cards_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "affiliate_user_scratch_cards_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "affiliate_scratch_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_visits: {
        Row: {
          ambassador_id: string
          created_at: string
          id: string
          retained: boolean
          visit_date: string
          visitor_ip: string
          visitor_session: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          id?: string
          retained?: boolean
          visit_date?: string
          visitor_ip?: string
          visitor_session?: string
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          id?: string
          retained?: boolean
          visit_date?: string
          visitor_ip?: string
          visitor_session?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_visits_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      album_seasons: {
        Row: {
          banner_url: string | null
          created_at: string
          description: string | null
          ends_at: string
          id: string
          is_active: boolean
          name: string
          reward_badge: string | null
          reward_credits: number
          reward_dantes: number
          reward_pack_id: string | null
          sort_order: number
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          ends_at: string
          id?: string
          is_active?: boolean
          name: string
          reward_badge?: string | null
          reward_credits?: number
          reward_dantes?: number
          reward_pack_id?: string | null
          sort_order?: number
          starts_at?: string
        }
        Update: {
          banner_url?: string | null
          created_at?: string
          description?: string | null
          ends_at?: string
          id?: string
          is_active?: boolean
          name?: string
          reward_badge?: string | null
          reward_credits?: number
          reward_dantes?: number
          reward_pack_id?: string | null
          sort_order?: number
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "album_seasons_reward_pack_id_fkey"
            columns: ["reward_pack_id"]
            isOneToOne: false
            referencedRelation: "card_packs"
            referencedColumns: ["id"]
          },
        ]
      }
      ambassador_pix: {
        Row: {
          holder_name: string
          pix_key: string
          pix_key_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          holder_name?: string
          pix_key: string
          pix_key_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          holder_name?: string
          pix_key?: string
          pix_key_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_pix_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ambassador_wallet_ledger: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          description?: string
          id?: string
          kind: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_wallet_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      ambassador_wallets: {
        Row: {
          auto_deposit: boolean
          balance: number
          created_at: string
          cycle_new: number
          cycle_weighted: number
          shared: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_deposit?: boolean
          balance?: number
          created_at?: string
          cycle_new?: number
          cycle_weighted?: number
          shared?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_deposit?: boolean
          balance?: number
          created_at?: string
          cycle_new?: number
          cycle_weighted?: number
          shared?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassador_wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      archived_chapters: {
        Row: {
          archive_reason: string
          body: string
          category_id: string | null
          chapter_number: number
          cover_image_url: string | null
          created_at: string
          id: string
          slug: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string
          body: string
          category_id?: string | null
          chapter_number: number
          cover_image_url?: string | null
          created_at?: string
          id?: string
          slug?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archive_reason?: string
          body?: string
          category_id?: string | null
          chapter_number?: number
          cover_image_url?: string | null
          created_at?: string
          id?: string
          slug?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "archived_chapters_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "library_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_credit_reservations: {
        Row: {
          balance_id: string
          created_at: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance_id: string
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          balance_id?: string
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_credit_reservations_balance_id_fkey"
            columns: ["balance_id"]
            isOneToOne: false
            referencedRelation: "user_campaign_credits"
            referencedColumns: ["id"]
          },
        ]
      }
      card_codes: {
        Row: {
          card_id: string
          code: string
          created_at: string
          redeemed_at: string | null
          redeemed_by: string | null
        }
        ComputedFields: never
        Insert: {
          card_id: string
          code: string
          created_at?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Update: {
          card_id?: string
          code?: string
          created_at?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "card_codes_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
        ]
      }
      card_pack_redemptions: {
        Row: {
          created_at: string
          id: string
          pack_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pack_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pack_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "card_pack_redemptions_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "card_packs"
            referencedColumns: ["id"]
          },
        ]
      }
      card_packs: {
        Row: {
          card_count: number
          cover_url: string
          created_at: string
          description: string
          guaranteed_card_type: string | null
          has_promo_code: boolean
          id: string
          is_active: boolean
          is_for_sale: boolean
          name: string
          price_dantes: number
          promo_code: string | null
        }
        ComputedFields: never
        Insert: {
          card_count?: number
          cover_url?: string
          created_at?: string
          description?: string
          guaranteed_card_type?: string | null
          has_promo_code?: boolean
          id?: string
          is_active?: boolean
          is_for_sale?: boolean
          name: string
          price_dantes?: number
          promo_code?: string | null
        }
        Update: {
          card_count?: number
          cover_url?: string
          created_at?: string
          description?: string
          guaranteed_card_type?: string | null
          has_promo_code?: boolean
          id?: string
          is_active?: boolean
          is_for_sale?: boolean
          name?: string
          price_dantes?: number
          promo_code?: string | null
        }
        Relationships: []
      }
      cards: {
        Row: {
          created_at: string
          description: string
          difficulty_stars: number
          id: string
          locked_hint: string
          max_supply: number | null
          name: string
          number: number
          photo_url: string
          points: number
          season_id: string | null
          sort_order: number
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          difficulty_stars?: number
          id?: string
          locked_hint?: string
          max_supply?: number | null
          name: string
          number?: number
          photo_url?: string
          points?: number
          season_id?: string | null
          sort_order?: number
          type?: string
        }
        Update: {
          created_at?: string
          description?: string
          difficulty_stars?: number
          id?: string
          locked_hint?: string
          max_supply?: number | null
          name?: string
          number?: number
          photo_url?: string
          points?: number
          season_id?: string | null
          sort_order?: number
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "cards_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "album_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      character_awards: {
        Row: {
          award_month: number | null
          award_type: string
          award_year: number | null
          chapter_number: number | null
          character_id: string
          created_at: string
          id: string
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          award_month?: number | null
          award_type: string
          award_year?: number | null
          chapter_number?: number | null
          character_id: string
          created_at?: string
          id?: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          award_month?: number | null
          award_type?: string
          award_year?: number | null
          chapter_number?: number | null
          character_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "character_awards_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      characters: {
        Row: {
          created_at: string
          id: string
          name: string
          photo_url: string
          presentation: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          photo_url?: string
          presentation?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          photo_url?: string
          presentation?: string
          sort_order?: number
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          imported_at: string | null
          role: string
          sarcasm_score: number | null
          session_id: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          imported_at?: string | null
          role: string
          sarcasm_score?: number | null
          session_id?: string | null
          source?: string
          user_id?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          imported_at?: string | null
          role?: string
          sarcasm_score?: number | null
          session_id?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          created_at: string
          id: string
          is_archived: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_archived?: boolean
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_archived?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_wallpapers: {
        Row: {
          access: string
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          name: string
          price_dantes: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          access?: string
          created_at?: string
          id?: string
          image_url: string
          is_active?: boolean
          name?: string
          price_dantes?: number
          sort_order?: number
        }
        Update: {
          access?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          name?: string
          price_dantes?: number
          sort_order?: number
        }
        Relationships: []
      }
      chatstories: {
        Row: {
          cover_url: string
          created_at: string
          id: string
          is_published: boolean
          slug: string
          sort_order: number
          synopsis: string
          title: string
        }
        ComputedFields: never
        Insert: {
          cover_url?: string
          created_at?: string
          id?: string
          is_published?: boolean
          slug: string
          sort_order?: number
          synopsis?: string
          title: string
        }
        Update: {
          cover_url?: string
          created_at?: string
          id?: string
          is_published?: boolean
          slug?: string
          sort_order?: number
          synopsis?: string
          title?: string
        }
        Relationships: []
      }
      chatstory_chapters: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          slug: string
          sort_order: number
          story_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          slug: string
          sort_order?: number
          story_id: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          slug?: string
          sort_order?: number
          story_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chatstory_chapters_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "chatstories"
            referencedColumns: ["id"]
          },
        ]
      }
      chatstory_characters: {
        Row: {
          avatar_url: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          avatar_url?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      chatstory_elements: {
        Row: {
          ad_tags: string[] | null
          chapter_id: string
          character_id: string | null
          content: string
          created_at: string
          id: string
          kind: string
          side: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          ad_tags?: string[] | null
          chapter_id: string
          character_id?: string | null
          content: string
          created_at?: string
          id?: string
          kind: string
          side?: string | null
          sort_order?: number
        }
        Update: {
          ad_tags?: string[] | null
          chapter_id?: string
          character_id?: string | null
          content?: string
          created_at?: string
          id?: string
          kind?: string
          side?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "chatstory_elements_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chatstory_chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chatstory_elements_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "chatstory_characters"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_retention_rules: {
        Row: {
          ambassador_id: string
          created_at: string
          description: string
          destinations: NonNullable<Json>
          id: string
          is_active: boolean
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          description?: string
          destinations?: NonNullable<Json>
          id?: string
          is_active?: boolean
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          description?: string
          destinations?: NonNullable<Json>
          id?: string
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "coin_retention_rules_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          status?: string
        }
        Relationships: []
      }
      credit_campaigns: {
        Row: {
          ambassador_id: string | null
          created_at: string
          credits: number
          ends_at: string
          id: string
          is_active: boolean
          name: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id?: string | null
          created_at?: string
          credits: number
          ends_at: string
          id?: string
          is_active?: boolean
          name: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          ambassador_id?: string | null
          created_at?: string
          credits?: number
          ends_at?: string
          id?: string
          is_active?: boolean
          name?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_campaigns_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      daily_checkin_chest_items: {
        Row: {
          config_id: string
          created_at: string
          id: string
          max_amount: number
          min_amount: number
          plan: string | null
          reference_id: string | null
          reward_type: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          config_id: string
          created_at?: string
          id?: string
          max_amount?: number
          min_amount?: number
          plan?: string | null
          reference_id?: string | null
          reward_type: string
          updated_at?: string
          weight?: number
        }
        Update: {
          config_id?: string
          created_at?: string
          id?: string
          max_amount?: number
          min_amount?: number
          plan?: string | null
          reference_id?: string | null
          reward_type?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_chest_items_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "daily_checkin_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkin_claims: {
        Row: {
          claim_date: string
          created_at: string
          day_number: number
          id: string
          rewards: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claim_date: string
          created_at?: string
          day_number: number
          id?: string
          rewards?: NonNullable<Json>
          user_id: string
        }
        Update: {
          claim_date?: string
          created_at?: string
          day_number?: number
          id?: string
          rewards?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkin_configs: {
        Row: {
          chest_item_count: number
          created_at: string
          id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          chest_item_count?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          chest_item_count?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_configs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkin_days: {
        Row: {
          config_id: string
          created_at: string
          credits_amount: number
          dantes_amount: number
          day_number: number
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config_id: string
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          day_number: number
          id?: string
          updated_at?: string
        }
        Update: {
          config_id?: string
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          day_number?: number
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_days_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "daily_checkin_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_checkin_state: {
        Row: {
          created_at: string
          last_claim_date: string | null
          last_day: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_claim_date?: string | null
          last_day?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          last_claim_date?: string | null
          last_day?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_checkin_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dante_breaks: {
        Row: {
          created_at: string
          days: number[]
          end_time: string
          id: string
          is_active: boolean
          message: string
          name: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number[]
          end_time: string
          id?: string
          is_active?: boolean
          message: string
          name: string
          start_time: string
        }
        Update: {
          created_at?: string
          days?: number[]
          end_time?: string
          id?: string
          is_active?: boolean
          message?: string
          name?: string
          start_time?: string
        }
        Relationships: []
      }
      dante_coffee_donations: {
        Row: {
          bottle_stored: number
          caffeine_added: number
          created_at: string
          id: string
          item_id: string | null
          price_dantes: number
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bottle_stored?: number
          caffeine_added?: number
          created_at?: string
          id?: string
          item_id?: string | null
          price_dantes?: number
          quantity?: number
          user_id: string
        }
        Update: {
          bottle_stored?: number
          caffeine_added?: number
          created_at?: string
          id?: string
          item_id?: string | null
          price_dantes?: number
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dante_coffee_donations_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "dante_coffee_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dante_coffee_donations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dante_coffee_items: {
        Row: {
          caffeine_pct: number
          created_at: string
          dante_rating: number
          description: string | null
          icon: string
          id: string
          is_active: boolean
          name: string
          price_dantes: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          caffeine_pct: number
          created_at?: string
          dante_rating?: number
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          price_dantes: number
          sort_order?: number
        }
        Update: {
          caffeine_pct?: number
          created_at?: string
          dante_rating?: number
          description?: string | null
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          price_dantes?: number
          sort_order?: number
        }
        Relationships: []
      }
      dante_knowledge: {
        Row: {
          created_at: string
          id: string
          instruction: string
          is_active: boolean
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instruction?: string
          is_active?: boolean
          sort_order?: number
          title?: string
        }
        Update: {
          created_at?: string
          id?: string
          instruction?: string
          is_active?: boolean
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      dante_report_actions: {
        Row: {
          action: string
          admin_id: string
          block_until: string | null
          created_at: string
          id: string
          note: string
          report_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          block_until?: string | null
          created_at?: string
          id?: string
          note?: string
          report_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action?: string
          admin_id?: string
          block_until?: string | null
          created_at?: string
          id?: string
          note?: string
          report_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dante_report_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "dante_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dante_report_actions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dante_reports: {
        Row: {
          admin_notes: string | null
          automatic_block_until: string | null
          created_at: string
          dante_response: string | null
          id: string
          reason_type: string
          reported_message_id: string | null
          reporter_type: string
          reviewed_at: string | null
          reviewed_by: string | null
          session_id: string | null
          severity: string
          status: string
          updated_at: string
          user_id: string
          user_message: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          automatic_block_until?: string | null
          created_at?: string
          dante_response?: string | null
          id?: string
          reason_type: string
          reported_message_id?: string | null
          reporter_type?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          session_id?: string | null
          severity?: string
          status?: string
          updated_at?: string
          user_id: string
          user_message: string
        }
        Update: {
          admin_notes?: string | null
          automatic_block_until?: string | null
          created_at?: string
          dante_response?: string | null
          id?: string
          reason_type?: string
          reported_message_id?: string | null
          reporter_type?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          session_id?: string | null
          severity?: string
          status?: string
          updated_at?: string
          user_id?: string
          user_message?: string
        }
        Relationships: [
          {
            foreignKeyName: "dante_reports_reported_message_id_fkey"
            columns: ["reported_message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dante_reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dante_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dante_wallet: {
        Row: {
          amb_yield_pct: number
          amb_yield_period: string
          balance: number
          id: number
          last_closing_at: string | null
          last_closing_date: string | null
          last_yield_at: string
          updated_at: string
          yield_pct: number
          yield_period: string
        }
        ComputedFields: never
        Insert: {
          amb_yield_pct?: number
          amb_yield_period?: string
          balance?: number
          id?: number
          last_closing_at?: string | null
          last_closing_date?: string | null
          last_yield_at?: string
          updated_at?: string
          yield_pct?: number
          yield_period?: string
        }
        Update: {
          amb_yield_pct?: number
          amb_yield_period?: string
          balance?: number
          id?: number
          last_closing_at?: string | null
          last_closing_date?: string | null
          last_yield_at?: string
          updated_at?: string
          yield_pct?: number
          yield_period?: string
        }
        Relationships: []
      }
      dante_wallet_auto_dist: {
        Row: {
          ambassador_id: string
          created_at: string
          id: string
          is_active: boolean
          note: string
          percent: number
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          note?: string
          percent: number
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          note?: string
          percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "dante_wallet_auto_dist_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
      dante_wallet_ledger: {
        Row: {
          ambassador_id: string | null
          amount: number
          created_at: string
          description: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id?: string | null
          amount: number
          created_at?: string
          description?: string
          id?: string
          kind: string
        }
        Update: {
          ambassador_id?: string | null
          amount?: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
        }
        Relationships: []
      }
      dante_warnings: {
        Row: {
          acknowledged_at: string | null
          created_at: string
          id: string
          message: string
          report_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          message: string
          report_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          message?: string
          report_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dante_warnings_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "dante_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dante_warnings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      faq_entries: {
        Row: {
          answer: string
          created_at: string | null
          id: string
          is_active: boolean | null
          question: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          question: string
          sort_order?: number | null
        }
        Update: {
          answer?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          question?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      game_wins: {
        Row: {
          created_at: string | null
          game_id: string
          game_type: string
          id: string
          reward_dantes: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          game_id: string
          game_type: string
          id?: string
          reward_dantes: number
          user_id: string
        }
        Update: {
          created_at?: string | null
          game_id?: string
          game_type?: string
          id?: string
          reward_dantes?: number
          user_id?: string
        }
        Relationships: []
      }
      hangman_games: {
        Row: {
          created_at: string | null
          hint: string
          id: string
          is_active: boolean | null
          reward_dantes: number
          secret_word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          hint?: string
          id?: string
          is_active?: boolean | null
          reward_dantes?: number
          secret_word: string
        }
        Update: {
          created_at?: string | null
          hint?: string
          id?: string
          is_active?: boolean | null
          reward_dantes?: number
          secret_word?: string
        }
        Relationships: []
      }
      library_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      manual_grants: {
        Row: {
          admin_id: string | null
          card_id: string | null
          created_at: string
          id: string
          kind: string
          points: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          card_id?: string | null
          created_at?: string
          id?: string
          kind: string
          points?: number | null
          user_id: string
        }
        Update: {
          admin_id?: string | null
          card_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          points?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_grants_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
        ]
      }
      monetag_settings: {
        Row: {
          created_at: string
          enabled: boolean
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      payment_offers: {
        Row: {
          badge_text: string | null
          created_at: string
          credits_amount: number
          dantes_amount: number
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          max_purchases_per_user: number | null
          name: string
          plan: string | null
          plan_days: number
          price_cents: number
          sort_order: number
          target_audience: string
          target_max_days: number | null
          target_min_days: number | null
          target_user_ids: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_text?: string | null
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_purchases_per_user?: number | null
          name: string
          plan?: string | null
          plan_days?: number
          price_cents: number
          sort_order?: number
          target_audience?: string
          target_max_days?: number | null
          target_min_days?: number | null
          target_user_ids?: string[] | null
          updated_at?: string
        }
        Update: {
          badge_text?: string | null
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_purchases_per_user?: number | null
          name?: string
          plan?: string | null
          plan_days?: number
          price_cents?: number
          sort_order?: number
          target_audience?: string
          target_max_days?: number | null
          target_min_days?: number | null
          target_user_ids?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          ambassador_id: string | null
          amount_cents: number
          benefit_expires_at: string | null
          checkout_url: string | null
          created_at: string
          credits_amount: number
          dantes_amount: number
          discount_cents: number
          id: string
          invoice_slug: string | null
          offer_id: string | null
          original_amount_cents: number | null
          paid_at: string | null
          plan: string | null
          shop_item_id: string | null
          shop_snapshot: Json | null
          status: string
          stock_reserved: boolean
          transaction_nsu: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id?: string | null
          amount_cents: number
          benefit_expires_at?: string | null
          checkout_url?: string | null
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          discount_cents?: number
          id?: string
          invoice_slug?: string | null
          offer_id?: string | null
          original_amount_cents?: number | null
          paid_at?: string | null
          plan?: string | null
          shop_item_id?: string | null
          shop_snapshot?: Json | null
          status?: string
          stock_reserved?: boolean
          transaction_nsu?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ambassador_id?: string | null
          amount_cents?: number
          benefit_expires_at?: string | null
          checkout_url?: string | null
          created_at?: string
          credits_amount?: number
          dantes_amount?: number
          discount_cents?: number
          id?: string
          invoice_slug?: string | null
          offer_id?: string | null
          original_amount_cents?: number | null
          paid_at?: string | null
          plan?: string | null
          shop_item_id?: string | null
          shop_snapshot?: Json | null
          status?: string
          stock_reserved?: boolean
          transaction_nsu?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_orders_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_orders_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "payment_offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_orders_shop_item_id_fkey"
            columns: ["shop_item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          birthdate: string | null
          caffeine_bottle: number | null
          caffeine_level: number | null
          created_at: string
          credits: number | null
          dante_affection_pct: number | null
          dante_affection_summary: string | null
          dante_affection_title: string | null
          dante_affection_updated_at: string | null
          dante_block_reason: string | null
          dante_blocked_until: string | null
          dante_immunity: boolean | null
          email: string | null
          full_name: string
          id: string
          last_message_date: string | null
          messages_month: number
          messages_today: number
          monthly_cycle_start: string
          phone: string
          plan: string
          plan_expires_at: string | null
          points: number
          role: string
        }
        ComputedFields: never
        Insert: {
          birthdate?: string | null
          caffeine_bottle?: number | null
          caffeine_level?: number | null
          created_at?: string
          credits?: number | null
          dante_affection_pct?: number | null
          dante_affection_summary?: string | null
          dante_affection_title?: string | null
          dante_affection_updated_at?: string | null
          dante_block_reason?: string | null
          dante_blocked_until?: string | null
          dante_immunity?: boolean | null
          email?: string | null
          full_name?: string
          id: string
          last_message_date?: string | null
          messages_month?: number
          messages_today?: number
          monthly_cycle_start?: string
          phone?: string
          plan?: string
          plan_expires_at?: string | null
          points?: number
          role?: string
        }
        Update: {
          birthdate?: string | null
          caffeine_bottle?: number | null
          caffeine_level?: number | null
          created_at?: string
          credits?: number | null
          dante_affection_pct?: number | null
          dante_affection_summary?: string | null
          dante_affection_title?: string | null
          dante_affection_updated_at?: string | null
          dante_block_reason?: string | null
          dante_blocked_until?: string | null
          dante_immunity?: boolean | null
          email?: string | null
          full_name?: string
          id?: string
          last_message_date?: string | null
          messages_month?: number
          messages_today?: number
          monthly_cycle_start?: string
          phone?: string
          plan?: string
          plan_expires_at?: string | null
          points?: number
          role?: string
        }
        Relationships: []
      }
      puzzle_games: {
        Row: {
          created_at: string | null
          id: string
          image_url: string
          is_active: boolean | null
          piece_count: number
          reward_dantes: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          piece_count?: number
          reward_dantes?: number
        }
        Update: {
          created_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          piece_count?: number
          reward_dantes?: number
        }
        Relationships: []
      }
      quiz_groups: {
        Row: {
          created_at: string | null
          description: string
          id: string
          is_active: boolean | null
          reward_dantes: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string
          id?: string
          is_active?: boolean | null
          reward_dantes?: number
          title: string
        }
        Update: {
          created_at?: string | null
          description?: string
          id?: string
          is_active?: boolean | null
          reward_dantes?: number
          title?: string
        }
        Relationships: []
      }
      quiz_questions: {
        Row: {
          correct_index: number
          created_at: string | null
          group_id: string
          id: string
          options: NonNullable<Json>
          question: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          correct_index: number
          created_at?: string | null
          group_id: string
          id?: string
          options: NonNullable<Json>
          question: string
          sort_order?: number | null
        }
        Update: {
          correct_index?: number
          created_at?: string | null
          group_id?: string
          id?: string
          options?: NonNullable<Json>
          question?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "quiz_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      season_reward_claims: {
        Row: {
          claimed_at: string
          id: string
          reward_credits: number
          reward_dantes: number
          reward_pack_cards: Json | null
          reward_pack_id: string | null
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          id?: string
          reward_credits?: number
          reward_dantes?: number
          reward_pack_cards?: Json | null
          reward_pack_id?: string | null
          season_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          id?: string
          reward_credits?: number
          reward_dantes?: number
          reward_pack_cards?: Json | null
          reward_pack_id?: string | null
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_reward_claims_reward_pack_id_fkey"
            columns: ["reward_pack_id"]
            isOneToOne: false
            referencedRelation: "card_packs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "season_reward_claims_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "album_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      secrets: {
        Row: {
          body: string
          created_at: string
          id: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          sort_order?: number
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          card_id: string | null
          created_at: string | null
          credits_amount: number | null
          credits_validity_days: number | null
          dantes_amount: number
          description: string
          file_url: string | null
          id: string
          is_active: boolean | null
          name: string
          price_cents: number
          price_dantes: number
          purchase_mode: string
          reward_type: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          card_id?: string | null
          created_at?: string | null
          credits_amount?: number | null
          credits_validity_days?: number | null
          dantes_amount?: number
          description?: string
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          price_cents?: number
          price_dantes?: number
          purchase_mode?: string
          reward_type: string
          stock?: number
        }
        Update: {
          card_id?: string | null
          created_at?: string | null
          credits_amount?: number | null
          credits_validity_days?: number | null
          dantes_amount?: number
          description?: string
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          price_cents?: number
          price_dantes?: number
          purchase_mode?: string
          reward_type?: string
          stock?: number
        }
        Relationships: []
      }
      shop_redemptions: {
        Row: {
          id: string
          item_id: string
          payment_order_id: string | null
          redeemed_at: string | null
          status: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          payment_order_id?: string | null
          redeemed_at?: string | null
          status?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string
          payment_order_id?: string | null
          redeemed_at?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_redemptions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_redemptions_payment_order_id_fkey"
            columns: ["payment_order_id"]
            isOneToOne: true
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      site_content: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      songs: {
        Row: {
          composition: string
          created_at: string
          id: string
          listener: string
          sort_order: number
          title: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          composition?: string
          created_at?: string
          id?: string
          listener?: string
          sort_order?: number
          title: string
          youtube_url?: string
        }
        Update: {
          composition?: string
          created_at?: string
          id?: string
          listener?: string
          sort_order?: number
          title?: string
          youtube_url?: string
        }
        Relationships: []
      }
      task_submissions: {
        Row: {
          answer: string
          created_at: string
          id: string
          reviewed_at: string | null
          reviewer_feedback: string | null
          status: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string
          created_at?: string
          id?: string
          reviewed_at?: string | null
          reviewer_feedback?: string | null
          status?: string
          task_id: string
          user_id?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          reviewed_at?: string | null
          reviewer_feedback?: string | null
          status?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          created_at: string
          description: string
          id: string
          points: number
          question: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          points?: number
          question?: string
          sort_order?: number
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          points?: number
          question?: string
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      user_campaign_credits: {
        Row: {
          campaign_id: string
          created_at: string
          expires_at: string
          id: string
          remaining: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          expires_at: string
          id?: string
          remaining: number
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          remaining?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_campaign_credits_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "credit_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_campaign_credits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_cards: {
        Row: {
          card_id: string
          created_at: string
          id: string
          quantity: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_id: string
          created_at?: string
          id?: string
          quantity?: number
          user_id?: string
        }
        Update: {
          card_id?: string
          created_at?: string
          id?: string
          quantity?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cards_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "cards"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      user_wallpapers: {
        Row: {
          created_at: string
          user_id: string
          wallpaper_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          wallpaper_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
          wallpaper_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_wallpapers_wallpaper_id_fkey"
            columns: ["wallpaper_id"]
            isOneToOne: false
            referencedRelation: "chat_wallpapers"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_reward_campaigns: {
        Row: {
          active: boolean
          advertiser_authorized: boolean
          created_at: string
          description: string
          destination_url: string
          id: string
          max_per_user: number | null
          max_total: number | null
          min_seconds: number
          recurrence_hours: number
          reward_dantes: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          advertiser_authorized?: boolean
          created_at?: string
          description?: string
          destination_url: string
          id?: string
          max_per_user?: number | null
          max_total?: number | null
          min_seconds?: number
          recurrence_hours?: number
          reward_dantes?: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          advertiser_authorized?: boolean
          created_at?: string
          description?: string
          destination_url?: string
          id?: string
          max_per_user?: number | null
          max_total?: number | null
          min_seconds?: number
          recurrence_hours?: number
          reward_dantes?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      visit_reward_visits: {
        Row: {
          campaign_id: string
          claimed_at: string | null
          created_at: string
          destination_url: string
          eligible_at: string
          expires_at: string
          id: string
          reward_dantes: number
          started_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          claimed_at?: string | null
          created_at?: string
          destination_url: string
          eligible_at: string
          expires_at: string
          id?: string
          reward_dantes: number
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          claimed_at?: string | null
          created_at?: string
          destination_url?: string
          eligible_at?: string
          expires_at?: string
          id?: string
          reward_dantes?: number
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_reward_visits_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "visit_reward_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_reward_visits_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_special_yield: {
        Row: {
          ambassador_id: string
          created_at: string
          pct: number
          period: string
        }
        ComputedFields: never
        Insert: {
          ambassador_id: string
          created_at?: string
          pct: number
          period: string
        }
        Update: {
          ambassador_id?: string
          created_at?: string
          pct?: number
          period?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_special_yield_ambassador_id_fkey"
            columns: ["ambassador_id"]
            isOneToOne: true
            referencedRelation: "affiliate_accounts"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      spotlights: {
        Row: {
          ativo: boolean | null
          codigo_html_desktop: string | null
          codigo_html_mobile: string | null
          created_at: string | null
          id: string | null
          image_desktop_url: string | null
          image_mobile_url: string | null
          link_url: string | null
          nome_interno: string | null
          peso_sorteio: number | null
          placement: Database["public"]["Enums"]["ad_placement"] | null
          plano: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio: Database["public"]["Enums"]["ad_tipo"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          codigo_html_desktop?: string | null
          codigo_html_mobile?: string | null
          created_at?: string | null
          id?: string | null
          image_desktop_url?: string | null
          image_mobile_url?: string | null
          link_url?: string | null
          nome_interno?: string | null
          peso_sorteio?: number | null
          placement?: Database["public"]["Enums"]["ad_placement"] | null
          plano?: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio?: Database["public"]["Enums"]["ad_tipo"] | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          codigo_html_desktop?: string | null
          codigo_html_mobile?: string | null
          created_at?: string | null
          id?: string | null
          image_desktop_url?: string | null
          image_mobile_url?: string | null
          link_url?: string | null
          nome_interno?: string | null
          peso_sorteio?: number | null
          placement?: Database["public"]["Enums"]["ad_placement"] | null
          plano?: Database["public"]["Enums"]["ad_plano"] | null
          tipo_anuncio?: Database["public"]["Enums"]["ad_tipo"] | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _apply_retention: {
        Args: { p_amb: string; p_base: number; p_rule: string }
        Returns: number
      }
      _cycle_bounds: {
        Args: { p_period: string }
        Returns: Record<string, unknown>
      }
      _draw_pack_card:
        | { Args: { p_type: string }; Returns: string }
        | { Args: { p_season_id?: string; p_type: string }; Returns: string }
      _grant_campaign_credits: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      _wallet_credit: {
        Args: {
          p_amb?: string
          p_amount: number
          p_desc: string
          p_kind: string
        }
        Returns: undefined
      }
      _wallet_ensure: { Args: { p_uid: string }; Returns: undefined }
      _wallet_move: {
        Args: {
          p_amount: number
          p_desc: string
          p_kind: string
          p_uid: string
        }
        Returns: undefined
      }
      _wallet_rate: {
        Args: { p_uid: string }
        Returns: Record<string, unknown>
      }
      acknowledge_dante_warning: {
        Args: { p_warning_id: string }
        Returns: undefined
      }
      activate_subscription_plan: {
        Args: { p_expires_at: string; p_plan: string; p_user_id: string }
        Returns: Json
      }
      admin_affiliate_adjust_coins: {
        Args: {
          p_ambassador_id: string
          p_amount: number
          p_apply_multiplier?: boolean
          p_reason?: string
        }
        Returns: Json
      }
      admin_affiliate_block: {
        Args: { p_ambassador_id: string; p_blocked: boolean; p_reason?: string }
        Returns: Json
      }
      admin_affiliate_performance: {
        Args: { p_ambassador_id: string }
        Returns: Json
      }
      admin_affiliate_send_notification: {
        Args: {
          p_ambassador_id: string
          p_message: string
          p_title: string
          p_type: string
        }
        Returns: Json
      }
      admin_affiliate_set_custom_rule: {
        Args: {
          p_ambassador_id: string
          p_coins_per_brl?: number
          p_commission_percent?: number
          p_credits_coins_per?: number
          p_credits_threshold?: number
          p_dantes_coins_per?: number
          p_dantes_threshold?: number
          p_discount_percent?: number
          p_plan_coins_override?: Json
          p_signup_coins?: number
          p_visit_batch_coins?: number
          p_visit_batch_size?: number
        }
        Returns: Json
      }
      admin_affiliate_update_redemption: {
        Args: { p_note?: string; p_redemption_id: string; p_status: string }
        Returns: Json
      }
      admin_attach_referral: {
        Args: { p_ambassador_id: string; p_referred_id: string }
        Returns: Json
      }
      admin_clone_daily_checkin_config: {
        Args: { p_user_id: string }
        Returns: string
      }
      admin_create_retention: {
        Args: {
          p_ambassador_id: string
          p_description: string
          p_destinations: Json
          p_retain_existing?: boolean
        }
        Returns: Json
      }
      admin_delete_retention: { Args: { p_id: string }; Returns: Json }
      admin_grant_card: {
        Args: { p_card_id: string; p_user_id: string }
        Returns: Json
      }
      admin_grant_dantes: {
        Args: { amount: number; target_user: string }
        Returns: undefined
      }
      admin_grant_points: {
        Args: { p_amount: number; p_user_id: string }
        Returns: Json
      }
      admin_grant_scratch_tickets: {
        Args: { p_ambassador_id: string; p_amount: number; p_note?: string }
        Returns: Json
      }
      admin_list_ambassadors: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_list_referrals: { Args: { p_ambassador_id: string }; Returns: Json }
      admin_list_wallets: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_manage_dante_report: {
        Args: {
          p_action: string
          p_duration?: string
          p_note?: string
          p_report_id: string
        }
        Returns: undefined
      }
      admin_read_redemptions: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          item_id: string
          payment_order_id: string | null
          redeemed_at: string | null
          status: string
          updated_at: string | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "shop_redemptions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_register_withdrawal: {
        Args: {
          p_ambassador_id: string
          p_coins: number
          p_item_name: string
          p_note: string
          p_pix_key: string
          p_pix_key_type: string
          p_status: string
        }
        Returns: Json
      }
      admin_remove_referral: { Args: { p_referral_id: string }; Returns: Json }
      admin_remove_special_yield: {
        Args: { p_ambassador_id: string }
        Returns: Json
      }
      admin_save_custom_rules: {
        Args: {
          p_ambassador_id: string
          p_coins_per_brl?: number
          p_commission_percent?: number
          p_credits_coins_per?: number
          p_credits_threshold?: number
          p_dantes_coins_per?: number
          p_dantes_threshold?: number
          p_discount_percent?: number
          p_plan_coins_override?: Json
          p_signup_coins?: number
          p_visit_batch_coins?: number
          p_visit_batch_size?: number
        }
        Returns: Json
      }
      admin_save_sales_rules: {
        Args: { p_ambassador_id: string; p_rules: Json; p_sales_only: boolean }
        Returns: Json
      }
      admin_search_unlinked_users: { Args: { p_query: string }; Returns: Json }
      admin_set_instant_retention: {
        Args: { p_ambassador_id: string; p_on: boolean }
        Returns: Json
      }
      admin_set_plan: {
        Args: { p_expires_at: string; p_plan: string; p_user_id: string }
        Returns: Json
      }
      admin_set_scratch_event: { Args: { p_active: boolean }; Returns: Json }
      admin_set_shared_wallet: {
        Args: { p_ambassador_id: string; p_on: boolean }
        Returns: Json
      }
      admin_set_special_yield: {
        Args: { p_ambassador_id: string; p_pct: number; p_period: string }
        Returns: Json
      }
      admin_toggle_retention: {
        Args: { p_active: boolean; p_id: string }
        Returns: Json
      }
      admin_wallet_add_autodist: {
        Args: { p_ambassador_id: string; p_note?: string; p_percent: number }
        Returns: Json
      }
      admin_wallet_remove_autodist: { Args: { p_id: string }; Returns: Json }
      admin_wallet_set_amb_yield: {
        Args: { p_pct: number; p_period: string }
        Returns: Json
      }
      admin_wallet_set_yield: {
        Args: { p_pct: number; p_period: string }
        Returns: Json
      }
      admin_wallet_transfer: {
        Args: { p_ambassador_id: string; p_amount: number; p_note?: string }
        Returns: Json
      }
      affiliate_active_multiplier: {
        Args: { p_ambassador_id: string }
        Returns: number
      }
      affiliate_add_credits_to_pool: {
        Args: { p_ambassador_id: string; p_credits: number; p_desc?: string }
        Returns: Json
      }
      affiliate_add_dantes_to_pool: {
        Args: { p_ambassador_id: string; p_dantes: number; p_desc?: string }
        Returns: Json
      }
      affiliate_my_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      affiliate_paused: { Args: Record<PropertyKey, never>; Returns: boolean }
      affiliate_purchase_terms: { Args: { p_user_id: string }; Returns: Json }
      affiliate_redeem: {
        Args: { p_item_id: string; p_pix_key?: string; p_pix_key_type?: string }
        Returns: Json
      }
      affiliate_scratch_draw: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      affiliate_scratch_event_active: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      affiliate_scratch_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      approve_task: { Args: { p_submission_id: string }; Returns: Json }
      archive_chat_session: { Args: { p_session_id: string }; Returns: Json }
      award_game_win: {
        Args: { p_game_id: string; p_game_type: string; p_reward: number }
        Returns: Json
      }
      award_referral_credits: {
        Args: { p_credits_used: number; p_referred_id: string }
        Returns: Json
      }
      award_referral_dantes: {
        Args: { p_dantes_amount: number; p_referred_id: string }
        Returns: Json
      }
      award_referral_signup: { Args: { p_referred_id: string }; Returns: Json }
      award_referral_subscription: {
        Args: { p_plan: string; p_referred_id: string }
        Returns: Json
      }
      become_ambassador: { Args: Record<PropertyKey, never>; Returns: Json }
      begin_reward_visit:
        | { Args: { p_campaign_id: string }; Returns: Json }
        | { Args: { p_campaign_id: string; p_user_id: string }; Returns: Json }
      buy_wallpaper: { Args: { p_id: string }; Returns: Json }
      campaign_ambassador_by_code: { Args: { p_code: string }; Returns: string }
      cancel_unlinked_shop_order: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      check_affiliate_account: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      claim_daily_checkin: { Args: { p_user_id: string }; Returns: Json }
      claim_reward_visit:
        | { Args: { p_visit_id: string }; Returns: Json }
        | { Args: { p_user_id: string; p_visit_id: string }; Returns: Json }
      claim_season_reward: { Args: { p_season_id: string }; Returns: Json }
      confirm_visit_retention: { Args: { p_visit_id: string }; Returns: Json }
      create_chat_session: { Args: { p_title?: string }; Returns: Json }
      create_shop_payment_order: {
        Args: { p_item_id: string; p_user_id: string }
        Returns: Json
      }
      dante_wallet_apply_yield: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      delete_chat_session: {
        Args: { p_session_id: string }
        Returns: undefined
      }
      donate_dante_coffee: { Args: { p_item_id: string }; Returns: Json }
      donate_dante_coffee_batch: { Args: { p_items: Json }; Returns: Json }
      ensure_affiliate_account: {
        Args: Record<PropertyKey, never>
        Returns: {
          block_reason: string | null
          coins: number
          created_at: string
          credits_pool_pending: number
          dantes_pool_pending: number
          instant_retention: boolean
          is_blocked: boolean
          referral_code: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "affiliate_accounts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_daily_credits: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fulfill_infinitepay_order: {
        Args: {
          p_amount_cents: number
          p_invoice_slug: string
          p_order_id: string
          p_transaction_nsu: string
        }
        Returns: Json
      }
      fulfill_infinitepay_order_core: {
        Args: {
          p_amount_cents: number
          p_invoice_slug: string
          p_order_id: string
          p_transaction_nsu: string
        }
        Returns: Json
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_campaign_credits: { Args: { p_user_id: string }; Returns: Json }
      get_user_session_limit: { Args: { p_user_id: string }; Returns: number }
      get_vault_secret: { Args: { secret_name: string }; Returns: string }
      import_lovable_conversation: {
        Args: { p_messages: Json; p_user_id: string }
        Returns: Json
      }
      increment_message_count: { Args: { p_uid: string }; Returns: undefined }
      is_admin:
        | { Args: Record<PropertyKey, never>; Returns: boolean }
        | { Args: { check_uid: string }; Returns: boolean }
      is_subscriber: { Args: { p_user_id: string }; Returns: boolean }
      link_referral: {
        Args: { p_referral_code: string; p_referred_id: string }
        Returns: Json
      }
      my_pending_report_sessions: {
        Args: Record<PropertyKey, never>
        Returns: {
          session_id: string
        }[]
      }
      my_visit_reward_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      open_card_pack: {
        Args: { p_code?: string; p_pack_id?: string }
        Returns: Json
      }
      plan_daily_limit: {
        Args: { p_expires: string; p_plan: string }
        Returns: number
      }
      plan_monthly_limit: {
        Args: { p_expires: string; p_plan: string }
        Returns: number
      }
      redeem_card_code: { Args: { p_code: string }; Returns: Json }
      redeem_shop_item: { Args: { p_item_id: string }; Returns: Json }
      reject_task: {
        Args: { p_feedback?: string; p_submission_id: string }
        Returns: Json
      }
      rename_chat_session: {
        Args: { p_session_id: string; p_title: string }
        Returns: undefined
      }
      reserve_campaign_credit: { Args: { p_user_id: string }; Returns: string }
      reset_daily_credits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reset_daily_messages: { Args: { p_uid: string }; Returns: number }
      seed_admin: { Args: Record<PropertyKey, never>; Returns: Json }
      settle_campaign_credit: {
        Args: { p_reservation_id: string; p_success: boolean }
        Returns: undefined
      }
      submit_dante_report: {
        Args: { p_message_id: string; p_reason: string }
        Returns: string
      }
      track_affiliate_visit: {
        Args: { p_code: string; p_ip_hash?: string; p_session?: string }
        Returns: Json
      }
      track_referral_credit_use: {
        Args: { p_credits?: number; p_referred_id: string }
        Returns: Json
      }
      unarchive_chat_session: { Args: { p_session_id: string }; Returns: Json }
      wallet_deposit: { Args: { p_amount: number }; Returns: Json }
      wallet_my: { Args: Record<PropertyKey, never>; Returns: Json }
      wallet_run_closing: { Args: Record<PropertyKey, never>; Returns: Json }
      wallet_send: { Args: { p_amount: number; p_code: string }; Returns: Json }
      wallet_set_auto: { Args: { p_on: boolean }; Returns: Json }
      wallet_withdraw: { Args: { p_amount: number }; Returns: Json }
    }
    Enums: {
      ad_placement: "home" | "html" | "infeed"
      ad_plano: "bronze" | "prata" | "ouro"
      ad_tipo: "ad" | "pub"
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
      ad_placement: ["home", "html", "infeed"],
      ad_plano: ["bronze", "prata", "ouro"],
      ad_tipo: ["ad", "pub"],
    },
  },
} as const
