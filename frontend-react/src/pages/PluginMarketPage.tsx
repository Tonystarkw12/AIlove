import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { PluginCard } from '../components/plugins/PluginCard';
import { ScopeBadges } from '../components/plugins/ScopeBadges';
import type { Plugin, PluginInstallation } from '../components/plugins/pluginTypes';

const API_BASE = API_BASE_URL;

type Tab = 'market' | 'installed';

export function PluginMarketPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('market');
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [installations, setInstallations] = useState<PluginInstallation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revoking, setRevoking] = useState<string | null>(null);

  const fetchMarket = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/plugins`);
      setPlugins(res.data.plugins || []);
    } catch {
      setError('插件市场加载失败');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchInstallations = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/oauth/installations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInstallations(res.data.installations || []);
    } catch {
      setError('授权列表加载失败');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const revoke = async (installationId: string) => {
    if (!confirm('撤销后该插件的数据将从龙虾档案中清除，确认？')) return;
    setRevoking(installationId);
    try {
      await axios.delete(`${API_BASE}/oauth/installations/${installationId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setInstallations(prev => prev.filter(i => i.installation_id !== installationId));
    } catch {
      alert('撤销失败');
    } finally {
      setRevoking(null);
    }
  };

  const startInstall = (plugin: Plugin) => {
    // CSRF state: browser-generated, round-trips through the consent page
    const state = Math.random().toString(36).slice(2);
    navigate(`/oauth/authorize?client_id=${encodeURIComponent(plugin.client_id)}&scope=${encodeURIComponent(plugin.data_scopes.join(' '))}&state=${state}`);
  };

  useEffect(() => {
    if (tab === 'market') fetchMarket();
    if (tab === 'installed') fetchInstallations();
  }, [tab, fetchMarket, fetchInstallations]);

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#ff6b6b]">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh p-4 pb-20">
      <div className="max-w-md md:max-w-3xl mx-auto pt-4">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🧩</div>
          <h1 className="text-2xl font-bold text-white">插件广场</h1>
          <p className="text-[#87CEEB] text-sm mt-2">接入你喜欢的社交平台，喂饱你的龙虾</p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 p-3 rounded-xl mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab('market')}
            className={`flex-1 py-2 rounded-xl font-bold transition-colors ${tab === 'market' ? 'bg-[#ff6b6b] text-white' : 'bg-white/10 text-[#87CEEB] hover:bg-white/15'}`}
          >
            市场
          </button>
          <button
            onClick={() => setTab('installed')}
            className={`flex-1 py-2 rounded-xl font-bold transition-colors ${tab === 'installed' ? 'bg-[#ff6b6b] text-white' : 'bg-white/10 text-[#87CEEB] hover:bg-white/15'}`}
          >
            我的授权
          </button>
        </div>

        {tab === 'market' ? (
          <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
            {plugins.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
                <div className="text-4xl mb-3">🧩</div>
                <p className="text-[#87CEEB]">还没有已上架的插件</p>
                <a href="/plugins/dev" className="inline-block mt-4 bg-[#ff6b6b] hover:bg-[#ff5252] text-white font-bold py-2 px-6 rounded-xl transition-colors">
                  成为第一个插件开发者
                </a>
              </div>
            ) : (
              plugins.map(plugin => (
                <PluginCard key={plugin.plugin_id} plugin={plugin} onInstall={startInstall} />
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
            {installations.length === 0 ? (
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
                <div className="text-4xl mb-3">🔗</div>
                <p className="text-[#87CEEB]">还没有授权任何插件</p>
                <p className="text-[#87CEEB] text-sm mt-1">去市场看看，让龙虾更懂你</p>
              </div>
            ) : (
              installations.map(installation => (
                <div key={installation.installation_id} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl overflow-hidden shrink-0">
                      {installation.icon_url
                        ? <img src={installation.icon_url} alt={installation.name} className="w-full h-full object-cover" />
                        : <span>🧩</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-bold">{installation.name}</h4>
                      <p className="text-[#87CEEB] text-xs">
                        授权于 {new Date(installation.granted_at).toLocaleDateString('zh-CN')}
                      </p>
                      <div className="mt-2">
                        <ScopeBadges scopes={installation.scopes} />
                      </div>
                    </div>
                    <button
                      onClick={() => revoke(installation.installation_id)}
                      disabled={revoking === installation.installation_id}
                      className="bg-red-500/20 text-red-300 px-3 py-2 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 shrink-0"
                    >
                      {revoking === installation.installation_id ? '处理中...' : '撤销'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
