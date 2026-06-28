import React, { useEffect, useState } from 'react'
import { Users, Store, ShoppingCart, DollarSign, Clock, TrendingUp } from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { axios } from '../../store'

const statusColor = { active: 'text-crypto', banned: 'text-danger', pending: 'text-amber' }

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p, i) => <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [chartData, setChartData] = useState([])
  const [recentOrders, setRecentOrders] = useState([])

  useEffect(() => {
    axios.get('/admin/stats').then(res => {
      if (res.success) {
        setStats(res.data)
        setRecentOrders(res.data.recentOrders || [])
        const orders = res.data.ordersByDay || []
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        setChartData(days.map((d, i) => ({ name: d, orders: orders[i] || 0, amount: (orders[i] || 0) * 150 })))
      }
    }).catch(e => console.error(e))
  }, [])

  const cards = stats ? [
    { label: '总用户', value: stats.totalUsers || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: '商户数', value: stats.totalMerchants || 0, icon: Store, color: 'text-crypto', bg: 'bg-crypto/10' },
    { label: '总订单', value: stats.totalOrders || 0, icon: ShoppingCart, color: 'text-amber', bg: 'bg-amber/10' },
    { label: '平台收益', value: `$${(stats.totalCommission || 0).toFixed(2)}`, icon: DollarSign, color: 'text-purple-400', bg: 'bg-purple-400/10' },
    { label: '待处理', value: stats.pendingOrders || 0, icon: Clock, color: 'text-danger', bg: 'bg-danger/10' },
    { label: '今日订单', value: stats.todayOrders || 0, icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-400/10' },
  ] : []

  return (
    <div className="p-6 page-enter space-y-5">
      <h1 className="text-white font-bold text-xl">管理后台</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {stats ? cards.map((c, i) => (
          <div key={i} className="glass-card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-gray-500">{c.label}</p>
              <div className={`w-8 h-8 ${c.bg} rounded-lg flex items-center justify-center`}>
                <c.icon size={16} className={c.color} />
              </div>
            </div>
            <p className="text-xl font-bold text-white">{c.value}</p>
          </div>
        )) : [1,2,3,4,5,6].map(i => <div key={i} className="glass-card p-4"><div className="h-16 rounded-lg shimmer" /></div>)}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card p-4">
          <h3 className="text-white font-medium text-sm mb-3">近7日订单量</h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={chartData}>
              <defs><linearGradient id="orderGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#00d4aa" stopOpacity={0.3}/><stop offset="95%" stopColor="#00d4aa" stopOpacity={0}/></linearGradient></defs>
              <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="orders" stroke="#00d4aa" fill="url(#orderGrad)" strokeWidth={2} name="订单数" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="glass-card p-4">
          <h3 className="text-white font-medium text-sm mb-3">近7日销售额</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="amount" fill="#8b5cf6" radius={[4,4,0,0]} name="销售额" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent orders */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-dark-700">
          <h3 className="text-white font-medium text-sm">最新订单</h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-500 border-b border-dark-700">
              <th className="text-left p-3 font-medium">订单号</th>
              <th className="text-left p-3 font-medium">买家</th>
              <th className="text-right p-3 font-medium">金额</th>
              <th className="text-center p-3 font-medium">状态</th>
              <th className="text-right p-3 font-medium">时间</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-gray-500">暂无订单</td></tr> :
             recentOrders.map(o => (
              <tr key={o.id} className="border-b border-dark-700/30 hover:bg-dark-700/30">
                <td className="p-3 text-gray-400 font-mono">{o.order_no}</td>
                <td className="p-3 text-gray-300">{o.user_nickname || o.email}</td>
                <td className="p-3 text-right text-primary">${o.total_amount}</td>
                <td className="p-3 text-center"><span className="badge badge-primary">{o.order_status}</span></td>
                <td className="p-3 text-right text-gray-500">{o.created_at?.split('T')[0]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
