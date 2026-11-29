import type { Plugin } from './pluginTypes';
import { ScopeBadges } from './ScopeBadges';

interface PluginCardProps {
  plugin: Plugin;
  onInstall?: (plugin: Plugin) => void;
}

// Marketplace card: icon + name + description + scope badges + install CTA
export function PluginCard({ plugin, onInstall }: PluginCardProps) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 border border-white/20">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl overflow-hidden shrink-0">
          {plugin.icon_url
            ? <img src={plugin.icon_url} alt={plugin.name} className="w-full h-full object-cover" />
            : <span>🧩</span>}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold text-white truncate">{plugin.name}</h3>
          <span className="text-[#87CEEB] text-xs">{plugin.slug}</span>
        </div>
      </div>

      {plugin.description && (
        <p className="text-[#B0E0E6] text-sm mb-3 line-clamp-3">{plugin.description}</p>
      )}

      <div className="mb-4">
        <ScopeBadges scopes={plugin.data_scopes} />
      </div>

      {onInstall && (
        <button
          onClick={() => onInstall(plugin)}
          className="w-full py-2.5 rounded-xl font-bold bg-linear-to-r from-[#ff6b6b] to-[#ff8e53] hover:from-[#ff5252] hover:to-[#ff7b40] text-white transition-colors"
        >
          授权接入
        </button>
      )}
    </div>
  );
}
