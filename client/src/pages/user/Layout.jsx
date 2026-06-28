import React, { useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Home, Grid3X3, ShoppingCart, Package, User, Store } from 'lucide-react'
import { useStore } from '../../store'

export default function UserLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { fetchCartCount, syncUser, user } = useStore()

  // 初始化时同步最新用户角色（商家审核通过后无需重新登录即可生效）
  useEffect(() => {
    syncUser()
    fetchCartCount()
  }, [])

  const isMerchant = user?.role === 'merchant'

  const tabs = isMerchant
    ? [
        { path: '/user', icon: Home, label: '首页' },
        { path: '/user/category', icon: Grid3X3, label: '分类' },
        { path: '/merchant', icon: Store, label: '商家' },
        { path: '/user/cart', icon: ShoppingCart, label: '购物车' },
        { path: '/user/profile', icon: User, label: '我的' },
      ]
    : [
        { path: '/user', icon: Home, label: '首页' },
        { path: '/user/category', icon: Grid3X3, label: '分类' },
        { path: '/user/cart', icon: ShoppingCart, label: '购物车' },
        { path: '/user/orders', icon: Package, label: '订单' },
        { path: '/user/profile', icon: User, label: '我的' },
      ]

  const currentTab = tabs.find(t =>
    t.path === '/user' ? location.pathname === '/user' : location.pathname.startsWith(t.path)
  )

  return (
    <div className="max-w-md mx-auto bg-dark-900 min-h-screen flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-dark-900/95 backdrop-blur-lg border-b border-dark-700">
        <div className="flex items-center justify-between px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-dark-700 rounded-lg transition-colors">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <div className="flex items-center gap-1.5">
            <span className="font-orbitron text-primary font-bold">Crypto</span>
            <span className="font-orbitron text-crypto font-bold">Mall</span>
          </div>
          <button onClick={() => navigate('/search')} className="p-2 hover:bg-dark-700 rounded-xl transition-colors">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </div>

      {/* Bottom Nav */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-dark-900/95 backdrop-blur-lg border-t border-dark-700 z-50">
        <div className="flex">
          {tabs.map(tab => {
            const isActive = tab.path === '/user' ? location.pathname === '/user' : location.pathname.startsWith(tab.path)
            const Icon = tab.icon
            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                className={`flex-1 flex flex-col items-center py-2.5 transition-colors ${isActive ? 'text-primary' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
                <span className="text-xs mt-0.5 font-medium">{tab.label}</span>
                {isActive && <div className="w-4 h-0.5 bg-primary rounded-full mt-1" />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
