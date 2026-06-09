export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  two_factor_enabled: boolean;
  preferred_auth_method: "email" | "phone" | "authenticator";
  timezone: string;
  language: string;
  theme: string;
  account_status: "active" | "suspended" | "deleting";
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string | null;
  is_pinned: boolean;
  is_archived: boolean;
  memory_enabled: boolean;
  model_used: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  tokens_used: number | null;
  memories_used: string[];
  metadata: Record<string, unknown>;
  created_at: string;
}

export type MemoryCategory =
  | "preference"
  | "fact"
  | "goal"
  | "relationship"
  | "project"
  | "habit"
  | "constraint"
  | "reminder";

export interface Memory {
  id: string;
  user_id: string;
  content: string;
  category: MemoryCategory;
  confidence: number;
  importance: number;
  source_message_id: string | null;
  is_archived: boolean;
  last_accessed: string;
  created_at: string;
  tags?: MemoryTag[];
}

export interface MemoryTag {
  id: string;
  memory_id: string;
  tag: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: "memory_extracted" | "team_invite" | "security_alert" | "system" | "reminder";
  title: string;
  message: string | null;
  is_read: boolean;
  data: Record<string, unknown>;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  avatar_url: string | null;
  owner_id: string;
  plan: "free" | "pro" | "enterprise";
  max_members: number;
  max_memories: number;
  billing_email: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: "owner" | "admin" | "member" | "viewer";
  invited_by: string | null;
  joined_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  device_name: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  ip_address: string | null;
  location: string | null;
  is_current: boolean;
  last_active_at: string;
  created_at: string;
}

export interface OtpCode {
  id: string;
  user_id: string;
  code: string;
  type: "email_verification" | "password_reset" | "login" | "phone_verification" | "account_deletion";
  method: "email" | "sms";
  attempts: number;
  max_attempts: number;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}
