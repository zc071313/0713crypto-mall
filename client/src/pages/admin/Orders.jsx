import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

const statusMap = {
  pending: { label: '待支付', color: 'badge-amber' },
  paid: { label: '待发货', color: 'badge-primary' },
  shipped: { label: '已发货', color: 'badge-crypto' },
  delivered: { label: '已送达', color: 'badge-crypto' },
  completed: { label: '已完成', color: 'badge-crypto' },
  cancelled: { label: '已取消', color: 'badge-danger' },
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/orders/admin/list').then(res => {
      if (res.success) setOrders(res.data?.orders || [])
    }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">订单管理</h1>
      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs border-b border-dark-700">
              <th className="text-left p-4 font-medium">订单号</th>
              <th className="text-left p-4 font-medium">买家</th>
              <th className="text-left p-4 font-medium">商户</th>
              <th className="text-right p-4 font-medium">金额</th>
              <th className="text-right p-4 font-medium">平台收益</th>
              <th className="text-center p-4 font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {loading ? [1,2,3,4,5].map(i => <tr key={i}><td colSpan={6} className="p-4"><div className="h-10 rounded shimmer" /></td></tr>) :
             orders.length === 0 ? <tr><td colSpan={6} className="p-8 text-center text-gray-500">暂无数据</td></tr> :
             orders.map(o => {
               const info = typeof o.items === 'string' ? JSON.parse(o.items || '[]') : (o.items || [])
               return (
               <tr key={o.id} className="border-b border-dark-700/50 hover:bg-dark-700/30 text-sm">
                 <td className="p-4 text-gray-400 font-mono text-xs">{o.id}</td>
                 <td className="p-4 text-gray-300 text-xs">{o.buyer_name || '-'}</td>
                 <td className="p-4 text-gray-400 text-xs">{o.shop_name || '-'}</td>
                 <td className="p-4 text-right text-primary font-medium">${o.total}</td>
                 <td className="p-4 text-right text-crypto font-medium">${o.commission || '0.00'}</td>
                 <td className="p-4 text-center"><span className={`badge ${statusMap[o.order_status]?.color || 'badge-primary'}`}>{statusMap[o.order_status]?.label || o.order_status}</span></td>
               </tr>
               )
             })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
