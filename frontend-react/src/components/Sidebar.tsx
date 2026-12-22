import { NavLink } from 'react-router-dom';
import { Home, Bot, MessageSquareHeart, User } from 'lucide-react';

const items = [
  { path: '/', label: '首页', icon: Home },
  { path: '/lobster', label: '我的龙虾', icon: Bot },
  { path: '/lobster/chat', label: '相亲对话', icon: MessageSquareHeart },
  { path: '/profile', label: '个人中心', icon: User },
];

export function Sidebar() {
  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-[76px] flex-col items-center py-5 z-50 bg-[#081220]/85 backdrop-blur-xl border-r border-white/10 shadow-[8px_0_30px_rgba(0,0,0,0.35)]">
      <NavLink to="/" className="mb-7 text-3xl inline-block filter drop-shadow-[0_0_12px_rgba(255,77,109,0.45)] hover:scale-110 transition-transform">
        🦞
      </NavLink>
      <nav className="flex flex-col gap-2 w-full px-2.5">
        {items.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `relative flex flex-col items-center gap-0.5 py-2.5 rounded-xl transition-all duration-200 group ${isActive ? 'bg-[#ff4d6d]/15 text-[#ff4d6d]' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight">{label}</span>
                {isActive && (
                  <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-7 rounded-full bg-[#ff4d6d] shadow-[0_0_10px_#ff4d6d]" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto text-[10px] text-slate-600 font-mono tracking-widest [writing-mode:vertical-rl] select-none">
        LOBLOVE
      </div>
    </aside>
  );
}
