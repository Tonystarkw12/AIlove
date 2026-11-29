import { useState } from 'react';
import type { Plugin } from './pluginTypes';
import { SCOPES } from './ScopeBadges';

export interface PluginFormValues {
  slug: string;
  name: string;
  description: string;
  icon_url: string;
  homepage_url: string;
  redirect_uris_text: string;
  data_scopes: string[];
}

interface PluginFormProps {
  initial?: Plugin | null;
  onSubmit: (values: PluginFormValues) => Promise<void>;
  submitLabel: string;
}

// Developer console form for registering/editing a plugin.
// redirect_uris entered one per line (exact-match callback whitelist);
// scopes are checkboxes. Slug is fixed after registration.
export function PluginForm({ initial, onSubmit, submitLabel }: PluginFormProps) {
  const [slug, setSlug] = useState(initial?.slug || '');
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [iconUrl, setIconUrl] = useState(initial?.icon_url || '');
  const [homepageUrl, setHomepageUrl] = useState(initial?.homepage_url || '');
  const [redirectUrisText, setRedirectUrisText] = useState(
    (initial?.redirect_uris || []).join('\n')
  );
  const [dataScopes, setDataScopes] = useState<string[]>(
    initial?.data_scopes || ['data:push']
  );

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({
        slug: initial?.slug || slug,
        name,
        description,
        icon_url: iconUrl,
        homepage_url: homepageUrl,
        redirect_uris_text: redirectUrisText,
        data_scopes: dataScopes,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">插件 ID（slug，注册后不可改）</label>
        <input
          type="text"
          value={initial?.slug || slug}
          onChange={e => setSlug(e.target.value)}
          disabled={!!initial}
          placeholder="netease-cloud-music"
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
        />
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">插件名称</label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
        />
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">插件描述</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
          rows={3}
        />
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">图标 URL</label>
        <input
          type="text"
          value={iconUrl}
          onChange={e => setIconUrl(e.target.value)}
          placeholder="https://…/icon.png"
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
        />
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">主页 URL</label>
        <input
          type="text"
          value={homepageUrl}
          onChange={e => setHomepageUrl(e.target.value)}
          placeholder="https://…"
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
        />
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">授权范围（scopes）</label>
        <div className="grid grid-cols-1 gap-2">
          {SCOPES.map(scope => (
            <label key={scope} className="flex items-center gap-2 text-[#B0E0E6] text-sm">
              <input
                type="checkbox"
                checked={dataScopes.includes(scope)}
                onChange={e => setDataScopes(
                  e.target.checked
                    ? [...dataScopes, scope]
                    : dataScopes.filter(s => s !== scope)
                )}
              />
              {scope}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="text-[#87CEEB] text-sm mb-1 block">回调 URL（redirect_uris，每行一个，精确匹配）</label>
        <textarea
          value={redirectUrisText}
          onChange={e => setRedirectUrisText(e.target.value)}
          placeholder={'https://my-server.example.com/oauth/callback'}
          className="w-full bg-[#1a3a5c] rounded-xl p-3 text-white placeholder-white/30 border border-white/10"
          rows={2}
        />
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3 rounded-xl font-bold bg-linear-to-r from-[#ff6b6b] to-[#ff8e53] hover:from-[#ff5252] hover:to-[#ff7b40] text-white transition-colors disabled:opacity-50"
      >
        {saving ? '保存中...' : submitLabel}
      </button>
    </form>
  );
}
