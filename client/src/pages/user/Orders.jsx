import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const TABS = [
  { id: 'all', label: '全部', icon: '📋' },
  { id: 'unpaid', label: '待支付', icon: '⏳' },
  { id: 'paid', label: '已支付', icon: '✅' },
  { id: 'shipped', label: '已发货', icon: '🚚' },
  { id: 'completed', label: '已完成', icon: '🎉' },
  { id: 'cancelled', label: '已取消', icon: '❌' },
]

export default function Orders() {
  const [tab, setTab] = useState('all')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    setLoading(true)
    const url = tab === 'all' ? '/orders' : `/orders?status=${tab}`
    axios.get(url).then(res => { if (res.success) setOrders(res.data.orders || []) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [tab])

  return (
    <div className="page-enter">
      <div className="sticky top-0 z-10 bg-dark-900/95 backdrop-blur-lg px-4 pt-3 pb-2">
        <h1 className="text-white font-bold text-lg mb-2">我的订单</h1>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-colors ${tab === t.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400'}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3 pb-24">
        {loading ? [1,2,3].map(i => <div key={i} className="h-32 rounded-xl shimmer" />) :
         orders.length === 0 ? <div className="text-center py-16 text-gray-500 text-sm">暂无订单</div> :
         orders.map(o => {
           const images = (o.items || []).slice(0, 3).map(item => {
             const imgs = typeof item.images === 'string' ? JSON.parse(item.images || '[]') : (item.images || [])
             return imgs[0]
           }).filter(Boolean)
           return (
             <div key={o.id} className="glass-card overflow-hidden" onClick={() => navigate(`/user/order/${o.id}`)}>
               <div className="p-3 border-b border-dark-700/50 flex justify-between items-center">
                 <span className="text-gray-500 text-xs font-mono">{o.order_no}</span>
                 <span className={`badge ${o.order_status === 'paid' ? 'badge-primary' : o.order_status === 'shipped' ? 'badge-crypto' : o.order_status === 'cancelled' ? 'badge-danger' : 'badge-amber'}`}>
                   {TABS.find(t => t.id === o.order_status)?.label || o.order_status}
                 </span>
               </div>
               <div className="p-3">
                 <div className="flex gap-2 mb-2">
                   {images.map((img, i) => <img key={i} src={img} className="w-14 h-14 rounded-lg object-cover" alt="" />)}
                   {(!images || images.length === 0) && <div className="w-14 h-14 rounded-lg bg-dark-700 flex items-center justify-center text-gray-600 text-xs">无图</div>}
                 </div>
                 <div className="flex items-center justify-between">
                   <span className="text-gray-500 text-xs">共{(o.items || []).reduce((s, i) => s + (i.quantity || 1), 0)}件商品</span>
                   <span className="text-primary font-bold">${o.total_amount}</span>
                 </div>
               </div>
             </div>
           )
         })}
      </div>
    </div>
  )
}
