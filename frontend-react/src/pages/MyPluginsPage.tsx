import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { PluginForm, type PluginFormValues } from '../components/plugins/PluginForm';
import { ScopeBadges } from '../components/plugins/ScopeBadges';
import type { Plugin } from '../components/plugins/pluginTypes';

const API_BASE = API_BASE_URL;

type StatusKey = 'sandbox' | 'pending' | 'published' | 'rejected';

const STATUS_BADGE: Record<StatusKey, { text: string; cls: string }> = {
  sandbox: { text: '沙盒中', cls: 'bg-white/10 text-[#87CEEB]' },
  pending: { text: '审核中', cls: 'bg-[#FFD93D]/20 text-[#FFD93D]' },
  published: { text: '已上架', cls: 'bg-[#4ECDC4]/20 text-[#4ECDC4]' },
  rejected: { text: '已拒绝', cls: 'bg-red-500/20 text-red-300' },
};

export function MyPluginsPage() {
  const { token } = useAuth();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [secretOnce, setSecretOnce] = useState<{ client_id: string; client_secret: string } | null>(null);
  const [actionError, setActionError] = useState('');

  const fetchMine = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/plugins/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPlugins(res.data.plugins || []);
    } catch {
      setActionError('插件列表加载失败');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchMine();
  }, [token, fetchMine]);

  const handleSubmitForm = async (values: PluginFormValues) => {
    setActionError('');
    const payload = {
      slug: values.slug,
      name: values.name,
      description: values.description,
      icon_url: values.icon_url,
      homepage_url: values.homepage_url,
      redirect_uris: values.redirect_uris_text.split('\n').map(s => s.trim()).filter(Boolean),
      data_scopes: values.data_scopes,
    };
    try {
      const res = await axios.post(`${API_BASE}/plugins`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSecretOnce(res.data.plugin);
      setShowForm(false);
      await fetchMine();
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.error?.message) {
        setActionError(err.response.data.error.message);
      } else {
        setActionError('注册失败');
      }
    }
  };

  const submitForReview = async (pluginId: string) => {
    setActionError('');
    try {
      await axios.post(`${API_BASE}/plugins/${pluginId}/submit`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchMine();
    } catch {
      setActionError('提交审核失败');
    }
  };

  const rotateSecret = async (pluginId: string) => {
    setActionError('');
    try {
      const res = await axios.post(`${API_BASE}/plugins/${pluginId}/rotate-secret`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSecretOnce(res.data);
      await fetchMine();
    } catch {
      setActionError('密钥轮换失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] flex items-center justify-center">
        <div className="text-2xl animate-pulse text-[#ff6b6b]">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-linear-to-b from-[#1a3a5c] to-[#0d1f33] p-4 pb-20">
      <div className="max-w-md md:max-w-3xl mx-auto pt-4">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2">🛠️</div>
          <h1 className="text-2xl font-bold text-white">插件开发台</h1>
        </div>

        {actionError && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-300 p-3 rounded-xl mb-4 text-sm text-center">
            {actionError}
          </div>
        )}

        {secretOnce && (
          <div className="bg-[#4ECDC4]/10 border border-[#4ECDC4]/30 rounded-2xl p-4 mb-4">
            <h2 className="text-[#4ECDC4] font-bold text-sm mb-2">🔑 凭证仅本次展示，请立即保存</h2>
            <div className="bg-[#1a3a5c] rounded-xl p-3 font-mono text-xs text-[#B0E0E6] break-all space-y-1">
              <p>client_id: {secretOnce.client_id}</p>
              <p>client_secret: {secretOnce.client_secret}</p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(`${secretOnce.client_id}:${secretOnce.client_secret}`);
                setSecretOnce(null);
              }}
              className="mt-3 w-full bg-[#306230] hover:bg-[#3d7a3d] text-white py-2 rounded-xl text-sm font-bold"
            >
              复制并隐藏
            </button>
          </div>
        )}

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="w-full py-3 rounded-xl font-bold bg-linear-to-r from-[#ff6b6b] to-[#ff8e53] text-white mb-4"
          >
            + 注册新插件
          </button>
        ) : (
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 mb-4 border border-white/20">
            <PluginForm onSubmit={handleSubmitForm} submitLabel="注册插件" />
          </div>
        )}

        <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
          {plugins.length === 0 && !showForm ? (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center">
              <div className="text-4xl mb-3">🧩</div>
              <p className="text-[#87CEEB]">还没有注册任何插件</p>
            </div>
          ) : (
            plugins.map(plugin => {
              const badge = STATUS_BADGE[plugin.status as StatusKey] || STATUS_BADGE.sandbox;
              const canSubmit = plugin.status === 'sandbox' || plugin.status === 'rejected';
              return (
                <div key={plugin.plugin_id} className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="text-white font-bold">{plugin.name}</h3>
                      <span className="text-[#87CEEB] text-xs">{plugin.slug} · {plugin.client_id}</span>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-xs font-bold ${badge.cls}`}>{badge.text}</span>
                  </div>

                  <div className="mb-2">
                    <ScopeBadges scopes={plugin.data_scopes} />
                  </div>

                  {plugin.review_note && (
                    <p className="text-red-300 text-xs mb-2">审核备注：{plugin.review_note}</p>
                  )}

                  <div className="flex gap-2">
                    {canSubmit && (
                      <button
                        onClick={() => submitForReview(plugin.plugin_id)}
                        className="flex-1 bg-[#4ECDC4] hover:bg-[#3dbdb5] text-white py-2 rounded-xl text-sm font-bold"
                      >
                        提交审核
                      </button>
                    )}
                    <button
                      onClick={() => rotateSecret(plugin.plugin_id)}
                      className="flex-1 bg-white/10 hover:bg-white/15 text-[#87CEEB] py-2 rounded-xl text-sm font-bold"
                    >
                      轮换密钥
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
