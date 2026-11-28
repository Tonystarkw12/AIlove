export interface Lobster {
  lobster_id: string;
  owner_id: string;
  name: string;
  personality_profile: Record<string, unknown>;
  avatar_url: string | null;
  status: 'active' | 'paused' | 'suspended';
  total_matches_evaluated: number;
  total_introductions_facilitated: number;
  last_active_at: string;
  matching_criteria: Record<string, unknown>;
  dealbreakers: string[];
  conversation_style: string;
  lobster_token: string | null;
  created_at: string;
  owner_nickname: string;
}

export interface LobsterStats {
  lobster: Lobster;
  activeChats: number;
  completedChats: number;
  pendingConsents: number;
}

export interface Subscription {
  plan_type: string;
  status: string;
  trial_ends_at: string | null;
  paid_ends_at: string | null;
  daysRemaining?: number;
}
