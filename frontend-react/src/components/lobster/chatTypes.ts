export interface ChatMessage {
  sender: 'a' | 'b' | 'system';
  content: string;
  timestamp: string;
}

export interface LobsterChat {
  chat_id: string;
  lobster_a_id: string;
  lobster_b_id: string;
  messages: ChatMessage[];
  session_status: string;
  compatibility_score: number | null;
  compatibility_analysis: string | null;
  outcome: string;
  owner_a_response: string | null;
  owner_b_response: string | null;
  other_owner_name: string;
  other_lobster_name: string;
  created_at: string;
}
