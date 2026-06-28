import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

const TABS = [
  { id: 'paid', label: '待发货' },
  { id: 'shipped', label: '已发货' },
  { id: 'completed', label: '已完成' },
  { id: 'cancelled', label: '已取消' },
]

export default function MerchantOrders() {
  const [tab, setTab] = useState('pending')
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [shippingNo, setShippingNo] = useState('')
  const [showShip, setShowShip] = useState(null)

  useEffect(() => {
    setLoading(true)
    axios.get(`/orders/merchant/list?status=${tab}`).then(res => { if (res.success) setOrders(res.data.orders || []) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [tab])

  const shipOrder = async (id) => {
    if (!shippingNo.trim()) return
    try {
      await axios.put(`/orders/${id}/ship`, { tracking_no: shippingNo })
      setOrders(prev => prev.filter(o => o.id !== id))
      setShowShip(null)
      setShippingNo('')
    } catch (e) { console.error(e) }
  }

  return (
    <div className="p-4 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">订单管理</h1>

      <div className="flex gap-1 overflow-x-auto mb-4 pb-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-colors ${tab === t.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? [1,2,3].map(i => <div key={i} className="h-32 rounded-xl shimmer" />) :
         orders.length === 0 ? <div className="text-center py-16 text-gray-500 text-sm">暂无订单</div> :
         orders.map(o => {
           const firstItem = (o.items || [])[0]
           const images = firstItem?.images ? (typeof firstItem.images === 'string' ? JSON.parse(firstItem.images) : firstItem.images) : []
           return (
             <div key={o.id} className="glass-card overflow-hidden">
               <div className="p-3 border-b border-dark-700/50 flex justify-between">
                 <span className="text-gray-500 text-xs font-mono">{o.order_no}</span>
                 <span className={`badge ${o.order_status === 'shipped' ? 'badge-crypto' : 'badge-amber'}`}>{TABS.find(t => t.id === o.order_status)?.label}</span>
               </div>
               <div className="p-3">
                 <div className="flex gap-3 mb-3">
                   {images[0] && <img src={images[0]} className="w-16 h-16 rounded-xl object-cover" alt="" />}
                   <div className="flex-1">
                     <p className="text-white text-sm">{firstItem?.product_name || '商品'}</p>
                     <p className="text-gray-500 text-xs">x{firstItem?.quantity || 1}</p>
                   </div>
                   <span className="text-primary font-bold">${o.total_amount}</span>
                 </div>
                 {o.order_status === 'pending' && (
                   <button onClick={() => setShowShip(o.id)} className="btn-primary w-full py-2 text-sm">填写物流发货</button>
                 )}
                 {o.shipping_no && (
                   <p className="text-gray-500 text-xs text-center mt-1">物流单号：{o.shipping_no}</p>
                 )}
               </div>
             </div>
           )
         })}
      </div>

      {showShip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass-card p-6 w-full max-w-sm">
            <h3 className="text-white font-bold mb-4">填写物流信息</h3>
            <input value={shippingNo} onChange={e => setShippingNo(e.target.value)} placeholder="请输入物流单号"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary mb-4" />
            <div className="flex gap-2">
              <button onClick={() => { setShowShip(null); setShippingNo('') }} className="flex-1 py-2 border border-dark-600 text-gray-400 rounded-xl text-sm">取消</button>
              <button onClick={() => shipOrder(showShip)} className="flex-1 btn-primary text-sm">确认发货</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
