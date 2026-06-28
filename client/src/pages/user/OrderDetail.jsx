import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const STEPS = ['下单成功', '已支付', '已发货', '已完成']

export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get(`/orders/${id}`).then(res => { if (res.success) setOrder(res.data) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [id])

  const currentStep = () => {
    const map = { unpaid: 0, paid: 1, shipped: 2, completed: 3, cancelled: -1 }
    return map[order?.order_status] ?? 0
  }

  const getStatusLabel = () => {
    const m = { unpaid: '待支付', paid: '已支付', shipped: '已发货', completed: '已完成', cancelled: '已取消' }
    return m[order?.order_status] || order?.order_status
  }

  const payOrder = async () => {
    try {
      const res = await axios.post(`/orders/${id}/pay`)
      if (res.success) setOrder({ ...order, order_status: 'paid' })
    } catch (e) { console.error(e) }
  }

  const confirmReceive = async () => {
    if (!confirm('确认收货？')) return
    try {
      await axios.put(`/orders/${id}/receive`)
      setOrder({ ...order, order_status: 'completed' })
    } catch (e) { console.error(e) }
  }

  if (loading) return <div className="p-6 flex justify-center"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>

  if (!order) return <div className="p-6 text-center text-gray-500 text-sm">订单不存在</div>

  const images = typeof order.items === 'object' && order.items[0]?.images
    ? (typeof order.items[0].images === 'string' ? JSON.parse(order.items[0].images) : order.items[0].images)
    : []
  const firstImage = Array.isArray(images) ? images[0] : null

  return (
    <div className="p-4 page-enter">
      {/* Status */}
      <div className="glass-card p-4 mb-4">
        <p className="text-xs text-gray-500 mb-1">订单状态</p>
        <p className={`font-bold text-lg ${order.order_status === 'cancelled' ? 'text-danger' : order.order_status === 'unpaid' ? 'text-amber' : 'text-crypto'}`}>
          {getStatusLabel()}
        </p>
        {order.order_status !== 'cancelled' && (
          <div className="flex items-center gap-2 mt-3">
            {STEPS.map((step, i) => (
              <React.Fragment key={step}>
                <div className="flex flex-col items-center">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${i <= currentStep() ? 'bg-crypto text-white' : 'bg-dark-700 text-gray-500'}`}>
                    {i < currentStep() ? '✓' : i + 1}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{step}</p>
                </div>
                {i < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${i < currentStep() ? 'bg-crypto' : 'bg-dark-700'}`} />}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Address */}
      {order.address && (
        <div className="glass-card p-4 mb-4">
          <p className="text-xs text-gray-500 mb-1">收货地址</p>
          <p className="text-white text-sm">{order.address.name} · {order.address.phone}</p>
          <p className="text-gray-500 text-xs mt-0.5">{[order.address.province, order.address.city, order.address.district, order.address.detail].filter(Boolean).join(' ')}</p>
        </div>
      )}

      {/* Items */}
      <div className="glass-card overflow-hidden mb-4">
        <div className="p-3">
          {order.items?.map((item, i) => {
            const itemImages = typeof item.images === 'string' ? JSON.parse(item.images || '[]') : (item.images || [])
            return (
              <div key={i} className="flex gap-3 py-2">
                <div className="w-16 h-16 rounded-xl bg-dark-700 overflow-hidden flex-shrink-0">
                  {itemImages[0] ? <img src={itemImages[0]} className="w-full h-full object-cover" alt={item.name} /> :
                   <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">无图</div>}
                </div>
                <div className="flex-1">
                  <p className="text-white text-xs line-clamp-2">{item.product_name || item.name}</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-primary font-bold text-sm">${item.price}</span>
                    <span className="text-gray-500 text-xs">x{item.quantity}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Info */}
      <div className="glass-card p-4 mb-24 space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">订单号</span>
          <span className="text-gray-400 font-mono text-xs">{order.order_no}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">支付方式</span>
          <span className="text-gray-400">{order.payment_method || 'USDT'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">下单时间</span>
          <span className="text-gray-400 text-xs">{order.created_at?.replace('T', ' ').split('.')[0]}</span>
        </div>
        {order.shipping_no && (
          <div className="flex justify-between">
            <span className="text-gray-500">物流单号</span>
            <span className="text-gray-400 font-mono text-xs">{order.shipping_no}</span>
          </div>
        )}
        <div className="flex justify-between pt-2 border-t border-dark-700">
          <span className="text-white font-medium">合计</span>
          <span className="text-primary font-bold">${order.total_amount}</span>
        </div>
      </div>

      {/* Actions */}
      {order.order_status === 'unpaid' && (
        <div className="fixed bottom-16 left-0 right-0 glass-card border-t border-dark-700 p-4">
          <button onClick={payOrder} className="btn-primary w-full py-3 text-sm">立即支付 ${order.total_amount}</button>
        </div>
      )}
      {order.order_status === 'shipped' && (
        <div className="fixed bottom-16 left-0 right-0 glass-card border-t border-dark-700 p-4">
          <button onClick={confirmReceive} className="btn-primary w-full py-3 text-sm">确认收货</button>
        </div>
      )}
    </div>
  )
}
