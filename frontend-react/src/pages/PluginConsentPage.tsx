import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { ScopeBadges } from '../components/plugins/ScopeBadges';
import type { Plugin } from '../components/plugins/pluginTypes';

const API_BASE = API_BASE_URL;

export function PluginConsentPage() {
  const { token } = useAuth();
  const [searchParams] = useSearchParams();
  const clientId = searchParams.get('client_id') || '';
  const scope = searchParams.get('scope') || 'data:push';
  const state = searchParams.get('state') || '';
  const [plugin, setPlugin] = useState<Plugin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await axios.get(`${API_BASE}/plugins/public/${clientId}`);
        if (!cancelled) setPlugin(res.data.plugin);
      } catch {
        if (!cancelled) setError('插件不存在或未上架');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [clientId]);

  const approve = async () => {
    setApproving(true);
    try {
      const res = await axios.post(`${API_BASE}/oauth/authorize`, {
        client_id: clientId,
        redirect_uri: plugin?.redirect_uris[0],
        scope,
        state,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // Full-page redirect to the plugin's registered callback with ?code&state
      window.location.href = res.data.redirect_url;
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else {
        setError('授权失败，请稍后重试');
      }
      setApproving(false);
    }
  };

  const deny = () => {
    if (!plugin) return;
    const url = new URL(plugin.redirect_uris[0]);
    url.searchParams.set('error', 'access_denied');
    if (state) url.searchParams.set('state', state);
    window.location.href = url.toString();
  };
  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#ff6b6b]">加载中...</div>
      </div>
    );
  }

  if (error || !plugin) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4">
        <div className="max-w-md md:max-w-2xl mx-auto pt-16 text-center">
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="text-xl font-bold text-white mb-2">{error || '插件不存在'}</h1>
          <p className="text-[#87CEEB] text-sm">请确认授权链接来自可信来源，或联系插件开发者。</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4">
      <div className="max-w-md md:max-w-2xl mx-auto pt-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-white/10 flex items-center justify-center text-3xl overflow-hidden mb-3">
            {plugin.icon_url
              ? <img src={plugin.icon_url} alt={plugin.name} className="w-full h-full object-cover" />
              : <span>🧩</span>}
          </div>
          <h1 className="text-xl font-bold text-white">
            {plugin.name} 申请访问你的龙虾档案
          </h1>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 mb-4 border border-white/20">
          <h2 className="text-white font-bold mb-3">该插件将获得：</h2>
          <ScopeBadges scopes={scope.split(/[\s,]+/).filter(Boolean)} />
          {plugin.description && (
            <p className="text-[#B0E0E6] text-sm mt-4">{plugin.description}</p>
          )}
        </div>

        <div className="bg-white/5 rounded-2xl p-4 mb-6 border border-white/10 text-[#87CEEB] text-xs space-y-1">
          <p>· 授权后插件服务器将收到一次性授权码，换取访问令牌</p>
          <p>· 你可以随时在「插件广场 → 我的授权」中撤销</p>
          <p>· 撤销后已推送的插件数据会一并清除</p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={deny}
            className="flex-1 py-3 rounded-xl font-bold bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            拒绝
          </button>
          <button
            onClick={approve}
            disabled={approving}
            className="flex-1 py-3 rounded-xl font-bold bg-linear-to-r from-[#ff6b6b] to-[#ff8e53] hover:from-[#ff5252] hover:to-[#ff7b40] text-white transition-colors disabled:opacity-50"
          >
            {approving ? '处理中...' : '同意授权'}
          </button>
        </div>
      </div>
    </div>
  );
}
