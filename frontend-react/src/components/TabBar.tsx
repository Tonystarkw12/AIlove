import { NavLink } from 'react-router-dom';
import { Home, Bot, MessageSquareHeart, User } from 'lucide-react';

interface TabItem {
  path: string;
  label: string;
  icon: typeof Home;
}

const tabs: TabItem[] = [
  { path: '/', label: '首页', icon: Home },
  { path: '/lobster', label: '我的龙虾', icon: Bot },
  { path: '/lobster/chat', label: '相亲对话', icon: MessageSquareHeart },
  { path: '/profile', label: '个人中心', icon: User },
];

export function TabBar() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-[#081220]/85 backdrop-blur-xl border-t border-white/10 z-50 safe-area-bottom shadow-[0_-8px_30px_rgba(0,0,0,0.4)]">
      <div className="flex justify-around items-center h-16 max-w-md mx-auto px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center w-full h-full transition-all duration-200 group ${
                  isActive
                    ? 'text-[#ff4d6d]'
                    : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`p-1 rounded-xl transition-all duration-200 active:scale-90 ${
                      isActive
                        ? 'bg-[#ff4d6d]/15 scale-110 shadow-[0_0_15px_rgba(255,77,109,0.35)]'
                        : 'group-hover:scale-105'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-[10px] font-medium mt-0.5 tracking-tight ${
                    isActive ? 'font-bold text-[#ff4d6d]' : 'text-slate-400'
                  }`}>
                    {tab.label}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-[#ff4d6d] shadow-[0_0_8px_#ff4d6d]" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
