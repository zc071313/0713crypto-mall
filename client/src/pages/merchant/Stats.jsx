import React from 'react'
import { TrendingUp, ShoppingBag, Package } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

const mockData = [
  { date: '周一', sales: 120, orders: 8 },
  { date: '周二', sales: 200, orders: 12 },
  { date: '周三', sales: 150, orders: 9 },
  { date: '周四', sales: 300, orders: 18 },
  { date: '周五', sales: 280, orders: 15 },
  { date: '周六', sales: 420, orders: 25 },
  { date: '周日', sales: 380, orders: 22 },
]

export default function MerchantStats() {
  return (
    <div className="page-enter px-4 pt-4 pb-8">
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
          { label: '本周销售额', value: '$1,848', icon: TrendingUp, color: 'text-crypto' },
          { label: '本周订单', value: '109', icon: ShoppingBag, color: 'text-primary' },
          { label: '商品总数', value: '8', icon: Package, color: 'text-amber' },
        ].map((s, i) => {
          const Icon = s.icon
          return (
            <div key={i} className="glass-card p-3">
              <Icon size={18} className={s.color} />
              <p className="text-white font-bold text-lg mt-2">{s.value}</p>
              <p className="text-gray-500 text-xs mt-0.5">{s.label}</p>
            </div>
          )
        })}
      </div>

      {/* Chart */}
      <div className="glass-card p-4 mb-4">
        <h3 className="text-white font-medium text-sm mb-4">销售趋势</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={mockData}>
            <XAxis dataKey="date" tick={{ fill: '#6B7280', fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip contentStyle={{ background: '#1F2937', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12 }} />
            <Line type="monotone" dataKey="sales" stroke="#06D6A0" strokeWidth={2} dot={{ fill: '#06D6A0', r: 3 }} />
            <Line type="monotone" dataKey="orders" stroke="#6C3AED" strokeWidth={2} dot={{ fill: '#6C3AED', r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-2">
          <span className="flex items-center gap-1 text-xs text-crypto">● 销售额</span>
          <span className="flex items-center gap-1 text-xs text-primary">● 订单数</span>
        </div>
      </div>

      {/* Top products */}
      <div className="glass-card p-4">
        <h3 className="text-white font-medium text-sm mb-3">热销商品</h3>
        {[
          { name: 'iPhone 15 Pro Max', sales: 128 },
          { name: 'MacBook Pro 14寸', sales: 86 },
          { name: 'Nike Air Jordan 1', sales: 180 },
          { name: '阳澄湖大闸蟹礼券', sales: 230 },
        ].map((p, i) => (
          <div key={i} className="flex items-center justify-between py-2 border-b border-dark-700 last:border-0">
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 w-4">{i + 1}</span>
              <span className="text-white text-sm">{p.name}</span>
            </div>
            <span className="text-crypto text-sm font-medium">{p.sales} 件</span>
          </div>
        ))}
      </div>
    </div>
  )
}
