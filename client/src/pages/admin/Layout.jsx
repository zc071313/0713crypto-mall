import React from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, Package, ClipboardList, DollarSign, Megaphone, Image, Settings, ShoppingBag, BarChart3 } from 'lucide-react'
import { useStore } from '../../store'

const menuItems = [
  { path: '/admin', icon: LayoutDashboard, label: '数据概览' },
  { path: '/admin/merchants', icon: Users, label: '商家管理', badge: 'pendingMerchants' },
  { path: '/admin/products', icon: Package, label: '商品审核', badge: 'pendingProducts' },
  { path: '/admin/orders', icon: ClipboardList, label: '订单管理' },
  { path: '/admin/users', icon: ShoppingBag, label: '用户管理' },
  { path: '/admin/finance', icon: DollarSign, label: '财务管理' },
  { path: '/admin/banners', icon: Image, label: '内容管理' },
  { path: '/admin/settings', icon: Settings, label: '系统设置' },
]

export default function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useStore()

  return (
    <div className="min-h-screen bg-dark-900 flex">
      {/* Sidebar */}
      <div className="w-56 bg-dark-800 border-r border-dark-700 flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-crypto flex items-center justify-center text-lg">🅒</div>
            <div>
              <span className="font-orbitron text-primary text-sm">Crypto</span>
              <span className="font-orbitron text-crypto text-sm">Mall</span>
              <p className="text-[10px] text-gray-500">管理中心</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map(item => {
            const isActive = item.path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(item.path)
            const Icon = item.icon
            return (
              <button key={item.path} onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-gray-400 hover:bg-dark-700 hover:text-white'}`}>
                <Icon size={18} strokeWidth={isActive ? 2.5 : 1.5} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-dark-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
              {user?.nickname?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs truncate">{user?.nickname}</p>
              <p className="text-gray-500 text-[10px]">管理员</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </div>
  )
}
