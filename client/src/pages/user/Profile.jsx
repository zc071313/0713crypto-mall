import React from 'react'
import { useNavigate } from 'react-router-dom'
import { User, MapPin, Wallet, Gift, Settings, LogOut, ChevronRight, Shield, Copy, Store } from 'lucide-react'
import { useStore } from '../../store'

export default function Profile() {
  const navigate = useNavigate()
  const { user, logout } = useStore()

  const menuItems = [
    { icon: MapPin, label: '收货地址', path: '/user/addresses', color: 'text-blue-400' },
    { icon: Wallet, label: '钱包管理', path: '/user/wallet', color: 'text-crypto' },
    { icon: Gift, label: '我的优惠券', path: '/user', color: 'text-amber' },
    { icon: Shield, label: '账户安全', path: '/user', color: 'text-primary' },
    { icon: Store, label: '商家中心', path: '/merchant', color: 'text-purple-400' },
  ]

  const handleLogout = () => {
    if (confirm('确定退出登录？')) {
      logout()
      navigate('/login')
    }
  }

  return (
    <div className="page-enter">
      {/* User info */}
      <div className="px-4 pt-4">
        <div className="glass-card p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-crypto flex items-center justify-center text-3xl flex-shrink-0">
            {user?.nickname?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-white font-bold text-lg">{user?.nickname || '用户'}</h2>
            <p className="text-gray-500 text-sm truncate">{user?.email}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="badge badge-crypto text-xs">UID {user?.id}</span>
              {user?.wallet_address && (
                <span className="text-xs text-gray-600 font-mono truncate max-w-[120px]">{user.wallet_address.slice(0, 8)}...</span>
              )}
            </div>
          </div>
          <button onClick={() => navigate('/user/profile')} className="p-2 hover:bg-dark-700 rounded-xl transition-colors">
            <Settings size={18} className="text-gray-500" />
          </button>
        </div>
      </div>

      {/* Quick actions */}
      <div className="px-4 pt-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: '收藏', value: '0' },
            { label: '足迹', value: '0' },
            { label: '推广', value: user?.referral_code || '-' },
          ].map((item, i) => (
            <button key={i} onClick={() => i === 2 && navigate('/user/promotion')} className="glass-card p-3 text-center hover:bg-dark-700 transition-colors">
              <p className="text-white font-bold text-sm">{item.value}</p>
              <p className="text-gray-500 text-xs mt-0.5">{item.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Menu */}
      <div className="px-4 pt-4">
        <div className="glass-card divide-y divide-dark-700">
          {menuItems.map(item => {
            const Icon = item.icon
            return (
              <button key={item.label} onClick={() => navigate(item.path)} className="w-full p-4 flex items-center gap-3 hover:bg-dark-700/50 transition-colors">
                <Icon size={20} className={item.color} />
                <span className="flex-1 text-left text-sm text-white">{item.label}</span>
                <ChevronRight size={16} className="text-gray-600" />
              </button>
            )
          })}
        </div>
      </div>

      {/* Logout */}
      <div className="px-4 pt-4 pb-8">
        <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-3 text-danger hover:bg-danger/10 rounded-xl transition-colors">
          <LogOut size={18} /> 退出登录
        </button>
      </div>
    </div>
  )
}
