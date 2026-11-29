export interface Plugin {
  plugin_id: string;
  slug: string;
  developer_id?: string;
  name: string;
  description: string;
  icon_url: string;
  homepage_url: string;
  redirect_uris: string[];
  data_scopes: string[];
  status: 'sandbox' | 'pending' | 'published' | 'rejected';
  client_id: string;
  review_note?: string;
  created_at?: string;
}

export interface PluginInstallation {
  installation_id: string;
  scopes: string[];
  status: string;
  granted_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  plugin_id: string;
  slug: string;
  name: string;
  description: string;
  icon_url: string;
}
