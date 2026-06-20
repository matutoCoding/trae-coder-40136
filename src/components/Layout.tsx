import { NavLink, Outlet } from 'react-router-dom';
import { Monitor, TicketPlus, Users, XCircle, Settings, Calendar, AlignJustify, Award, BarChart3 } from 'lucide-react';

const navItems = [
  { path: '/', icon: Monitor, label: '叫号大屏' },
  { path: '/ticket', icon: TicketPlus, label: '取号' },
  { path: '/console', icon: Users, label: '叫号控制台' },
  { path: '/missed', icon: XCircle, label: '过号管理' },
  { path: '/lanes', icon: Settings, label: '检测线管理' },
  { path: '/schedule', icon: Calendar, label: '排期日历' },
  { path: '/slots', icon: AlignJustify, label: '时段管理' },
  { path: '/certificate', icon: Award, label: '合格标核发' },
  { path: '/stats', icon: BarChart3, label: '统计报表' },
];

export default function Layout() {
  return (
    <div className="flex h-screen bg-gov-dark text-white">
      <aside className="w-64 bg-gov border-r border-gov-light/30 flex flex-col">
        <div className="p-6 border-b border-gov-light/30">
          <h1 className="text-xl font-bold text-gov-glow">车辆检测管理系统</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map(({ path, icon: Icon, label }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-gov-accent text-white shadow-lg shadow-gov-accent/30'
                    : 'text-gray-300 hover:bg-gov-light/50 hover:text-white'
                }`
              }
            >
              <Icon size={20} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
