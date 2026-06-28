import React, { useEffect, useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { LayoutDashboard, Package, ClipboardList, DollarSign, User, Store } from 'lucide-react'
import { useStore, axios } from '../../store'

const tabs = [
  { path: '/merchant', icon: LayoutDashboard, label: '首页' },
  { path: '/merchant/products', icon: Package, label: '商品' },
  { path: '/merchant/orders', icon: ClipboardList, label: '订单' },
  { path: '/merchant/finance', icon: DollarSign, label: '财务' },
  { path: '/merchant/shop', icon: Store, label: '店铺' },
]

export default function MerchantLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useStore()
  const [hasApprovedShop, setHasApprovedShop] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Only show tabs if user is a merchant with approved shop
    if (user?.role === 'merchant') {
      axios.get('/shops/merchant/my').then(res => {
        if (res.success && res.data?.status === 'approved') {
          setHasApprovedShop(true)
        }
      }).catch(() => {}).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [user?.role])

  const currentTab = tabs.find(t => t.path === '/merchant' ? location.pathname === '/merchant' : location.pathname.startsWith(t.path))

  // Don't show tabs if user is not a merchant or doesn't have an approved shop
  const showTabs = !loading && hasApprovedShop

  return (
    <div className="max-w-md mx-auto bg-dark-900 min-h-screen flex flex-col">
      <div className="sticky top-0 z-50 bg-dark-900/95 backdrop-blur-lg border-b border-dark-700">
        <div className="flex items-center justify-between px-4 h-14">
          <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-dark-700 rounded-lg">
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span className="text-white font-bold text-base">{currentTab?.label || '商家中心'}</span>
          <div className="w-9" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </div>
      {showTabs && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-dark-900/95 backdrop-blur-lg border-t border-dark-700 z-50">
          <div className="flex">
            {tabs.map(tab => {
              const isActive = tab.path === '/merchant' ? location.pathname === '/merchant' : location.pathname.startsWith(tab.path)
              const Icon = tab.icon
              return (
                <button key={tab.path} onClick={() => navigate(tab.path)}
                  className={`flex-1 flex flex-col items-center py-2.5 transition-colors ${isActive ? 'text-crypto' : 'text-gray-500'}`}>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
                  <span className="text-xs mt-0.5 font-medium">{tab.label}</span>
                  {isActive && <div className="w-4 h-0.5 bg-crypto rounded-full mt-1" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
