
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admins_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"application_messages": {
                  Row: {
                    "application_id": string,"author_id": string,"body": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application_id": string,"author_id"?: string,"body": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "application_id"?: string,"author_id"?: string,"body"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "application_messages_application_id_fkey"
      columns: ["application_id"]
isOneToOne: false
      referencedRelation: "applications"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "application_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"applications": {
                  Row: {
                    "applicant_id": string,"created_at": string,"decided_at": string | null,"ended_at": string | null,"id": string,"message": string,"role_id": string,"share_links": boolean,"startup_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_id"?: string,"created_at"?: string,"decided_at"?: string | null,"ended_at"?: string | null,"id"?: string,"message": string,"role_id": string,"share_links"?: boolean,"startup_id": string,"status"?: string
                  }
                  Update: {
                    "applicant_id"?: string,"created_at"?: string,"decided_at"?: string | null,"ended_at"?: string | null,"id"?: string,"message"?: string,"role_id"?: string,"share_links"?: boolean,"startup_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "applications_applicant_id_fkey"
      columns: ["applicant_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "applications_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"blocked_members": {
                  Row: {
                    "blocked_by": string | null,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_by"?: string | null,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "blocked_by"?: string | null,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocked_members_blocked_by_fkey"
      columns: ["blocked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocked_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"edited_at": string | null,"id": string,"startup_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"startup_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"startup_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"event_attendees": {
                  Row: {
                    "created_at": string,"event_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_attendees_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_attendees_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "attendee_count": number,"created_at": string,"description": string,"id": string,"name": string,"online": boolean,"owner_id": string | null,"place": string | null,"search": string | null,"slug": string,"starts_at": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attendee_count"?: number,"created_at"?: string,"description": string,"id"?: string,"name": string,"online"?: boolean,"owner_id"?: string | null,"place"?: string | null,"search"?: never,"slug"?: string,"starts_at": string,"url"?: string | null
                  }
                  Update: {
                    "attendee_count"?: number,"created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"online"?: boolean,"owner_id"?: string | null,"place"?: string | null,"search"?: never,"slug"?: string,"starts_at"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"follows": {
                  Row: {
                    "created_at": string,"startup_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"startup_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"startup_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "follows_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follows_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"forum_moderators": {
                  Row: {
                    "created_at": string,"forum_id": string | null,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"forum_id"?: string | null,"id"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"forum_id"?: string | null,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "forum_moderators_forum_id_fkey"
      columns: ["forum_id"]
isOneToOne: false
      referencedRelation: "forums"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "forum_moderators_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"forum_stats": {
                  Row: {
                    "replies": number,"reputation": number,"solutions": number,"topics": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "replies"?: number,"reputation"?: number,"solutions"?: number,"topics"?: number,"user_id": string
                  }
                  Update: {
                    "replies"?: number,"reputation"?: number,"solutions"?: number,"topics"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "forum_stats_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"forums": {
                  Row: {
                    "about_en": string,"about_tr": string,"id": string,"last_topic_id": string | null,"name_en": string,"name_tr": string,"parent_id": string | null,"post_count": number,"slug": string,"sort": number,"staff_only": boolean,"topic_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "about_en"?: string,"about_tr"?: string,"id"?: string,"last_topic_id"?: string | null,"name_en": string,"name_tr": string,"parent_id"?: string | null,"post_count"?: number,"slug": string,"sort"?: number,"staff_only"?: boolean,"topic_count"?: number
                  }
                  Update: {
                    "about_en"?: string,"about_tr"?: string,"id"?: string,"last_topic_id"?: string | null,"name_en"?: string,"name_tr"?: string,"parent_id"?: string | null,"post_count"?: number,"slug"?: string,"sort"?: number,"staff_only"?: boolean,"topic_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "forums_last_topic_id_fkey"
      columns: ["last_topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "forums_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "forums"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_log": {
                  Row: {
                    "action": string,"created_at": string,"id": string,"moderator_id": string | null,"reason": string | null,"topic_id": string | null,"topic_title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"id"?: string,"moderator_id"?: string | null,"reason"?: string | null,"topic_id"?: string | null,"topic_title": string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"id"?: string,"moderator_id"?: string | null,"reason"?: string | null,"topic_id"?: string | null,"topic_title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_log_moderator_id_fkey"
      columns: ["moderator_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"data": NonNullable<Json>,"id": string,"kind": string,"read_at": string | null,"subject": string,"url": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"kind": string,"read_at"?: string | null,"subject": string,"url": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"data"?: NonNullable<Json>,"id"?: string,"kind"?: string,"read_at"?: string | null,"subject"?: string,"url"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"opportunities": {
                  Row: {
                    "checked_on": string | null,"city": string | null,"conditions": string | null,"conditions_en": string | null,"created_at": string,"deadline": string | null,"id": string,"key_dates": string | null,"key_dates_en": string | null,"kind": string,"name": string,"organization": string,"published": boolean,"rolling": boolean,"search": string | null,"slug": string,"stages": (string)[],"summary": string | null,"summary_en": string | null,"support": string | null,"support_en": string | null,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_on"?: string | null,"city"?: string | null,"conditions"?: string | null,"conditions_en"?: string | null,"created_at"?: string,"deadline"?: string | null,"id"?: string,"key_dates"?: string | null,"key_dates_en"?: string | null,"kind": string,"name": string,"organization": string,"published"?: boolean,"rolling"?: boolean,"search"?: never,"slug"?: string,"stages"?: (string)[],"summary"?: string | null,"summary_en"?: string | null,"support"?: string | null,"support_en"?: string | null,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "checked_on"?: string | null,"city"?: string | null,"conditions"?: string | null,"conditions_en"?: string | null,"created_at"?: string,"deadline"?: string | null,"id"?: string,"key_dates"?: string | null,"key_dates_en"?: string | null,"kind"?: string,"name"?: string,"organization"?: string,"published"?: boolean,"rolling"?: boolean,"search"?: never,"slug"?: string,"stages"?: (string)[],"summary"?: string | null,"summary_en"?: string | null,"support"?: string | null,"support_en"?: string | null,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"opportunity_reports": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"opportunity_id": string,"reporter_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"opportunity_id": string,"reporter_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"opportunity_id"?: string,"reporter_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "opportunity_reports_opportunity_id_fkey"
      columns: ["opportunity_id"]
isOneToOne: false
      referencedRelation: "opportunities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opportunity_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_details": {
                  Row: {
                    "bio": string | null,"city": string | null,"members_only": boolean,"skills": (string)[],"title": string | null,"user_id": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"city"?: string | null,"members_only"?: boolean,"skills"?: (string)[],"title"?: string | null,"user_id": string,"website"?: string | null
                  }
                  Update: {
                    "bio"?: string | null,"city"?: string | null,"members_only"?: boolean,"skills"?: (string)[],"title"?: string | null,"user_id"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_details_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_links": {
                  Row: {
                    "github": string | null,"linkedin": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "github"?: string | null,"linkedin"?: string | null,"user_id": string
                  }
                  Update: {
                    "github"?: string | null,"linkedin"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_links_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_member_details": {
                  Row: {
                    "experience": string | null,"fields": (string)[],"user_id": string,"weekly_hours": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "experience"?: string | null,"fields"?: (string)[],"user_id": string,"weekly_hours"?: number | null
                  }
                  Update: {
                    "experience"?: string | null,"fields"?: (string)[],"user_id"?: string,"weekly_hours"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_member_details_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"full_name": string,"id": string,"seeking_team": boolean,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"full_name": string,"id": string,"seeking_team"?: boolean,"username": string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"seeking_team"?: boolean,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"replies": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"edited_at": string | null,"id": string,"no": number,"reaction_counts": NonNullable<Json>,"topic_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"no"?: number,"reaction_counts"?: NonNullable<Json>,"topic_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"no"?: number,"reaction_counts"?: NonNullable<Json>,"topic_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "replies_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "replies_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"reply_reactions": {
                  Row: {
                    "created_at": string,"kind": string,"reply_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"kind": string,"reply_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"kind"?: string,"reply_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reply_reactions_reply_id_fkey"
      columns: ["reply_id"]
isOneToOne: false
      referencedRelation: "replies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reply_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "author_id": string | null,"created_at": string,"id": string,"reason": string,"reporter_id": string | null,"resolved_at": string | null,"snapshot": string | null,"status": string,"target_id": string,"target_type": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"created_at"?: string,"id"?: string,"reason": string,"reporter_id"?: string | null,"resolved_at"?: string | null,"snapshot"?: string | null,"status"?: string,"target_id": string,"target_type": string,"url"?: string | null
                  }
                  Update: {
                    "author_id"?: string | null,"created_at"?: string,"id"?: string,"reason"?: string,"reporter_id"?: string | null,"resolved_at"?: string | null,"snapshot"?: string | null,"status"?: string,"target_id"?: string,"target_type"?: string,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"is_open": boolean,"kind": string,"search": string | null,"skills": (string)[],"slug": string,"startup_id": string,"title": string,"work_mode": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"id"?: string,"is_open"?: boolean,"kind": string,"search"?: never,"skills"?: (string)[],"slug"?: string,"startup_id": string,"title": string,"work_mode": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"is_open"?: boolean,"kind"?: string,"search"?: never,"skills"?: (string)[],"slug"?: string,"startup_id"?: string,"title"?: string,"work_mode"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "roles_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"saved_opportunities": {
                  Row: {
                    "created_at": string,"opportunity_id": string,"reminded_for": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"opportunity_id": string,"reminded_for"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"opportunity_id"?: string,"reminded_for"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_opportunities_opportunity_id_fkey"
      columns: ["opportunity_id"]
isOneToOne: false
      referencedRelation: "opportunities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saved_opportunities_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"startup_members": {
                  Row: {
                    "hidden": boolean,"joined_at": string,"role_title": string,"startup_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden"?: boolean,"joined_at"?: string,"role_title": string,"startup_id": string,"user_id": string
                  }
                  Update: {
                    "hidden"?: boolean,"joined_at"?: string,"role_title"?: string,"startup_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "startup_members_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "startup_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"startups": {
                  Row: {
                    "audience": string,"city": string | null,"cover_path": string | null,"created_at": string,"demo_url": string | null,"field": string,"id": string,"logo_path": string | null,"name": string,"opportunity_id": string | null,"owner_id": string,"problem": string,"search": string | null,"slug": string,"solution": string,"stage": string,"tagline": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience": string,"city"?: string | null,"cover_path"?: string | null,"created_at"?: string,"demo_url"?: string | null,"field": string,"id"?: string,"logo_path"?: string | null,"name": string,"opportunity_id"?: string | null,"owner_id"?: string,"problem": string,"search"?: never,"slug"?: string,"solution": string,"stage": string,"tagline": string,"updated_at"?: string
                  }
                  Update: {
                    "audience"?: string,"city"?: string | null,"cover_path"?: string | null,"created_at"?: string,"demo_url"?: string | null,"field"?: string,"id"?: string,"logo_path"?: string | null,"name"?: string,"opportunity_id"?: string | null,"owner_id"?: string,"problem"?: string,"search"?: never,"slug"?: string,"solution"?: string,"stage"?: string,"tagline"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "startups_opportunity_id_fkey"
      columns: ["opportunity_id"]
isOneToOne: false
      referencedRelation: "opportunities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "startups_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"team_messages": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"id": string,"startup_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"id"?: string,"startup_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"startup_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_messages_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "team_messages_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"topic_follows": {
                  Row: {
                    "created_at": string,"topic_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"topic_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"topic_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "topic_follows_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topic_follows_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"topic_reads": {
                  Row: {
                    "read_at": string,"topic_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "read_at"?: string,"topic_id": string,"user_id"?: string
                  }
                  Update: {
                    "read_at"?: string,"topic_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "topic_reads_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topic_reads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"topic_votes": {
                  Row: {
                    "created_at": string,"topic_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"topic_id": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"topic_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "topic_votes_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topic_votes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"topics": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"edited_at": string | null,"forum_id": string,"id": string,"kind": string,"last_post_at": string,"last_poster_id": string | null,"locked": boolean,"pinned": boolean,"reply_count": number,"reply_seq": number,"search": string | null,"slug": string,"solution_id": string | null,"solved": boolean,"tags": (string)[],"title": string,"view_count": number,"vote_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"edited_at"?: string | null,"forum_id": string,"id"?: string,"kind": string,"last_post_at"?: string,"last_poster_id"?: string | null,"locked"?: boolean,"pinned"?: boolean,"reply_count"?: number,"reply_seq"?: number,"search"?: never,"slug"?: string,"solution_id"?: string | null,"solved"?: boolean,"tags"?: (string)[],"title": string,"view_count"?: number,"vote_count"?: number
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"forum_id"?: string,"id"?: string,"kind"?: string,"last_post_at"?: string,"last_poster_id"?: string | null,"locked"?: boolean,"pinned"?: boolean,"reply_count"?: number,"reply_seq"?: number,"search"?: never,"slug"?: string,"solution_id"?: string | null,"solved"?: boolean,"tags"?: (string)[],"title"?: string,"view_count"?: number,"vote_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "topics_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topics_forum_id_fkey"
      columns: ["forum_id"]
isOneToOne: false
      referencedRelation: "forums"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topics_last_poster_id_fkey"
      columns: ["last_poster_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "topics_solution_id_fkey"
      columns: ["solution_id"]
isOneToOne: false
      referencedRelation: "replies"
      referencedColumns: ["id"]
    }
                  ]
                },"updates": {
                  Row: {
                    "author_id": string | null,"body": string,"created_at": string,"edited_at": string | null,"id": string,"startup_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"startup_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"startup_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "updates_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "updates_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                },"user_settings": {
                  Row: {
                    "lang": string | null,"muted": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "lang"?: string | null,"muted"?: (string)[],"user_id": string
                  }
                  Update: {
                    "lang"?: string | null,"muted"?: (string)[],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_settings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_items": {
                  Row: {
                    "author_id": string | null,"body": string | null,"created_at": string,"done": boolean,"due_on": string | null,"id": string,"kind": string,"startup_id": string,"title": string | null,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body"?: string | null,"created_at"?: string,"done"?: boolean,"due_on"?: string | null,"id"?: string,"kind": string,"startup_id": string,"title"?: string | null,"url"?: string | null
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string | null,"created_at"?: string,"done"?: boolean,"due_on"?: string | null,"id"?: string,"kind"?: string,"startup_id"?: string,"title"?: string | null,"url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_items_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_items_startup_id_fkey"
      columns: ["startup_id"]
isOneToOne: false
      referencedRelation: "startups"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_applications":
{ Args: { "p_limit"?: number,"p_offset"?: number }; Returns: {
              "applicant": string,"created_at": string,"decided_at": string,"id": string,"role": string,"startup": string,"startup_slug": string,"status": string,"total": number,"username": string
            }[]
                           },
"admin_members":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_q"?: string }; Returns: {
              "created_at": string,"email": string,"full_name": string,"id": string,"is_admin": boolean,"is_blocked": boolean,"startup_count": number,"total": number,"username": string
            }[]
                           },
"admin_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"can_moderate_forum":
{ Args: { "p_forum": string }; Returns: boolean
                           },
"choose_solution":
{ Args: { "p_reply": string,"p_topic": string }; Returns: undefined
                           },
"decide_application":
{ Args: { "p_accept": boolean,"p_id": string }; Returns: undefined
                           },
"delete_account":
{ Args: { "p_password"?: string }; Returns: string
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"has_password":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"moderate_reply":
{ Args: { "p_reason"?: string,"p_reply": string }; Returns: undefined
                           },
"moderate_topic":
{ Args: { "p_action": string,"p_forum"?: string,"p_reason"?: string,"p_topic": string }; Returns: undefined
                           },
"my_unused_images":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"remove_login":
{ Args: { "p_method": string }; Returns: string
                           },
"resolve_report":
{ Args: { "p_id": string,"p_remove": boolean }; Returns: undefined
                           },
"search_events":
{ Args: { "q"?: string }; Returns: {
              "attendee_count": number,
"created_at": string,
"description": string,
"id": string,
"name": string,
"online": boolean,
"owner_id": string | null,
"place": string | null,
"search": string | null,
"slug": string,
"starts_at": string,
"url": string | null
            }[]
                          SetofOptions: {
        from: "*"
        to: "events"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_opportunities":
{ Args: { "q"?: string }; Returns: {
              "checked_on": string | null,
"city": string | null,
"conditions": string | null,
"conditions_en": string | null,
"created_at": string,
"deadline": string | null,
"id": string,
"key_dates": string | null,
"key_dates_en": string | null,
"kind": string,
"name": string,
"organization": string,
"published": boolean,
"rolling": boolean,
"search": string | null,
"slug": string,
"stages": (string)[],
"summary": string | null,
"summary_en": string | null,
"support": string | null,
"support_en": string | null,
"updated_at": string,
"url": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "opportunities"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_people":
{ Args: { "p_city"?: string,"p_hours"?: number,"q"?: string }; Returns: {
              "avatar_path": string | null,
"created_at": string,
"full_name": string,
"id": string,
"seeking_team": boolean,
"username": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_roles":
{ Args: { "only_mine"?: boolean,"p_city"?: string,"p_opportunity"?: string,"q"?: string }; Returns: {
              "created_at": string,
"description": string,
"id": string,
"is_open": boolean,
"kind": string,
"search": string | null,
"skills": (string)[],
"slug": string,
"startup_id": string,
"title": string,
"work_mode": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "roles"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_startups":
{ Args: { "only_hiring"?: boolean,"q"?: string }; Returns: {
              "audience": string,
"city": string | null,
"cover_path": string | null,
"created_at": string,
"demo_url": string | null,
"field": string,
"id": string,
"logo_path": string | null,
"name": string,
"opportunity_id": string | null,
"owner_id": string,
"problem": string,
"search": string | null,
"slug": string,
"solution": string,
"stage": string,
"tagline": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "startups"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_topics":
{ Args: { "only_followed"?: boolean,"only_unread"?: boolean,"q"?: string }; Returns: {
              "author_id": string | null,
"body": string,
"created_at": string,
"edited_at": string | null,
"forum_id": string,
"id": string,
"kind": string,
"last_post_at": string,
"last_poster_id": string | null,
"locked": boolean,
"pinned": boolean,
"reply_count": number,
"reply_seq": number,
"search": string | null,
"slug": string,
"solution_id": string | null,
"solved": boolean,
"tags": (string)[],
"title": string,
"view_count": number,
"vote_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "topics"
        isOneToOne: false
        isSetofReturn: true
      } },
"set_blocked":
{ Args: { "p_blocked": boolean,"p_user": string }; Returns: undefined
                           },
"set_moderator":
{ Args: { "p_forum": string,"p_on": boolean,"p_user": string }; Returns: undefined
                           },
"verify_password":
{ Args: { "p_password": string }; Returns: string
                           },
"view_topic":
{ Args: { "p_count"?: boolean,"p_id": string }; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
