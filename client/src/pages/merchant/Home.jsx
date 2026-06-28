import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, DollarSign, ShoppingCart, CheckCircle, Store, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useStore, axios } from '../../store'

export default function MerchantHome() {
  const navigate = useNavigate()
  const { user, token, updateUser } = useStore()
  const [shop, setShop] = useState(null) // null = not loaded, undefined = no shop, object = has shop
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [applyLoading, setApplyLoading] = useState(false)
  const [form, setForm] = useState({ shop_name: '', description: '' })
  const [formError, setFormError] = useState('')

  // Fetch shop status
  useEffect(() => {
    axios.get('/shops/merchant/my').then(res => {
      if (res.success && res.data) {
        setShop(res.data)
        // 店铺已审核通过，同步前端角色为 merchant（后端已升级，前端 store 需跟上）
        if (res.data.status === 'approved' && user?.role !== 'merchant') {
          updateUser({ role: 'merchant' })
        }
        if (res.data.status === 'approved') {
          fetchStats()
        } else {
          setLoading(false)
        }
      } else {
        setShop(undefined)
        setLoading(false)
      }
    }).catch(err => {
      // No shop or error - show apply form
      setShop(undefined)
      setLoading(false)
    })
  }, [])

  const fetchStats = () => {
    axios.get('/shops/merchant/stats').then(res => {
      if (res.success) setStats(res.data)
    }).catch(e => console.error(e)).finally(() => setLoading(false))
  }

  const handleApply = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!form.shop_name.trim() || form.shop_name.trim().length < 2) {
      setFormError('请输入2-20个字符的店铺名称')
      return
    }
    setApplyLoading(true)
    try {
      const res = await axios.post('/shops/merchant/apply', form)
      if (res.success) {
        // Refresh shop status
        const shopRes = await axios.get('/shops/merchant/my')
        if (shopRes.success) setShop(shopRes.data)
      }
    } catch (err) {
      setFormError(err?.message || '申请失败')
    } finally {
      setApplyLoading(false)
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="p-6 page-enter space-y-5">
        <div className="h-8 w-32 rounded shimmer" />
        <div className="h-4 w-48 rounded shimmer" />
        <div className="grid grid-cols-4 gap-2">
          {[1,2,3,4].map(i => <div key={i} className="h-16 rounded-xl shimmer" />)}
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 rounded-xl shimmer" />)}
        </div>
      </div>
    )
  }

  // No shop, show apply form
  if (!shop) {
    return (
      <div className="p-6 page-enter space-y-6">
        <div>
          <h1 className="text-white font-bold text-xl mb-1">商家中心</h1>
          <p className="text-gray-500 text-xs">成为商家享受专属店铺权益</p>
        </div>

        <div className="glass-card p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/10 flex items-center justify-center mx-auto">
            <Store size={32} className="text-purple-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">成为商家</h2>
            <p className="text-gray-500 text-sm mt-1">开通店铺后即可上架商品、接收订单</p>
          </div>
        </div>

        <form onSubmit={handleApply} className="glass-card p-5 space-y-4">
          <h3 className="text-white font-medium text-sm">填写店铺信息</h3>
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
              <AlertCircle size={16} className="text-red-400 flex-shrink-0" />
              <p className="text-red-400 text-sm">{formError}</p>
            </div>
          )}
          <div>
            <label className="block text-gray-400 text-sm mb-1.5">店铺名称 *</label>
            <input
              type="text"
              value={form.shop_name}
              onChange={e => setForm(f => ({ ...f, shop_name: e.target.value }))}
              placeholder="请输入店铺名称"
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500 transition-colors"
              maxLength={30}
            />
          </div>
          <div>
            <label className="block text-gray-400 text-sm mb-1.5">店铺简介</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="简单介绍一下你的店铺吧（选填）"
              rows={3}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-purple-500 transition-colors resize-none"
              maxLength={200}
            />
          </div>
          <button
            type="submit"
            disabled={applyLoading}
            className="w-full py-3 bg-gradient-to-r from-purple-500 to-crypto text-white font-bold rounded-xl disabled:opacity-50 transition-opacity"
          >
            {applyLoading ? '提交中...' : '提交开店申请'}
          </button>
        </form>
      </div>
    )
  }

  // Has shop but pending
  if (shop.status === 'pending') {
    return (
      <div className="p-6 page-enter space-y-6">
        <div>
          <h1 className="text-white font-bold text-xl mb-1">商家中心</h1>
          <p className="text-gray-500 text-xs">您的开店申请正在审核中</p>
        </div>

        <div className="glass-card p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto">
            <Clock size={32} className="text-amber-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">审核中</h2>
            <p className="text-gray-500 text-sm mt-1">您的开店申请已提交，请等待管理员审核</p>
          </div>
          <div className="bg-dark-800 rounded-xl p-4 text-left space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">店铺名称</span>
              <span className="text-white">{shop.shop_name}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">申请状态</span>
              <span className="badge badge-amber text-xs">审核中</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">申请时间</span>
              <span className="text-gray-400 text-xs">{shop.created_at?.split('T')[0]}</span>
            </div>
          </div>
          <p className="text-gray-600 text-xs">审核通过后您将获得商家权限</p>
        </div>
      </div>
    )
  }

  // Has shop but rejected
  if (shop.status === 'rejected') {
    return (
      <div className="p-6 page-enter space-y-6">
        <div>
          <h1 className="text-white font-bold text-xl mb-1">商家中心</h1>
          <p className="text-gray-500 text-xs">您的开店申请未通过</p>
        </div>

        <div className="glass-card p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto">
            <AlertCircle size={32} className="text-red-400" />
          </div>
          <div>
            <h2 className="text-white font-bold text-lg">申请未通过</h2>
            {shop.reject_reason && (
              <p className="text-red-400 text-sm mt-1">原因：{shop.reject_reason}</p>
            )}
          </div>
          <button
            onClick={() => { setShop(undefined); setForm({ shop_name: '', description: '' }) }}
            className="w-full py-3 bg-gradient-to-r from-purple-500 to-crypto text-white font-bold rounded-xl transition-opacity"
          >
            重新申请
          </button>
        </div>
      </div>
    )
  }

  // Approved shop, show dashboard
  const cards = stats ? [
    { label: '今日收入', value: `$${(stats.todayRevenue || 0).toFixed(2)}`, icon: DollarSign, color: 'text-crypto', bg: 'bg-crypto/10' },
    { label: '待处理', value: stats.pendingOrders || 0, icon: Clock, color: 'text-amber', bg: 'bg-amber/10' },
    { label: '本月收入', value: `$${(stats.monthRevenue || 0).toFixed(2)}`, icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-400/10' },
    { label: '全部订单', value: stats.totalOrders || 0, icon: ShoppingCart, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  ] : []

  return (
    <div className="p-6 page-enter space-y-5">
      <div>
        <h1 className="text-white font-bold text-xl mb-1">商家中心</h1>
        <p className="text-gray-500 text-xs">{shop.shop_name} · 欢迎回来</p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: '商品管理', path: '/merchant/products', emoji: '📦' },
          { label: '订单管理', path: '/merchant/orders', emoji: '📋' },
          { label: '财务管理', path: '/merchant/finance', emoji: '💰' },
          { label: '店铺设置', path: '/merchant/shop', emoji: '⚙️' },
        ].map(action => (
          <button key={action.label} onClick={() => navigate(action.path)}
            className="glass-card p-3 flex flex-col items-center gap-1.5 hover:bg-dark-700 transition-colors">
            <span className="text-lg">{action.emoji}</span>
            <span className="text-gray-400 text-xs">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        {loading ? [1,2,3,4].map(i => <div key={i} className="h-24 rounded-xl shimmer" />) :
         cards.map((c, i) => (
          <div key={i} className="glass-card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-500">{c.label}</p>
              <div className={`w-8 h-8 ${c.bg} rounded-lg flex items-center justify-center`}>
                <c.icon size={16} className={c.color} />
              </div>
            </div>
            <p className="text-xl font-bold text-white">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700">
          <h3 className="text-white font-medium text-sm">最新订单</h3>
        </div>
        <div className="divide-y divide-dark-700">
          {(stats?.recentOrders || []).slice(0, 5).map(o => (
            <div key={o.id} className="p-3 flex items-center justify-between">
              <div>
                <p className="text-white text-sm font-mono text-xs">{o.order_no}</p>
                <p className="text-gray-500 text-xs mt-0.5">{o.created_at?.split('T')[0]}</p>
              </div>
              <div className="text-right">
                <p className="text-primary font-medium text-sm">${o.total_amount}</p>
                <span className={`badge badge-sm ${o.order_status === 'pending' ? 'badge-amber' : 'badge-crypto'}`}>{o.order_status}</span>
              </div>
            </div>
          ))}
          {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
            <div className="p-8 text-center text-gray-500 text-sm">暂无订单</div>
          )}
        </div>
      </div>
    </div>
  )
}
