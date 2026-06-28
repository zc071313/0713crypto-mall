import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const PAYMENT_METHODS = [
  { id: 'TRX', name: 'TRON (TRX)', symbol: '💎', color: 'text-crypto', desc: '推荐 · 手续费低' },
  { id: 'USDT', name: 'Tether (USDT)', symbol: '💵', color: 'text-green-400', desc: '稳定币' },
  { id: 'ETH', name: 'Ethereum (ETH)', symbol: 'Ξ', color: 'text-purple-400', desc: '以太坊网络' },
  { id: 'BTC', name: 'Bitcoin (BTC)', symbol: '₿', color: 'text-orange-400', desc: '比特币网络' },
]

export default function Checkout() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [items, setItems] = useState(state?.items || [])
  const [addresses, setAddresses] = useState([])
  const [selectedAddr, setSelectedAddr] = useState(null)
  const [payment, setPayment] = useState('TRX')
  const [placing, setPlacing] = useState(false)
  const [showAddr, setShowAddr] = useState(false)

  useEffect(() => {
    if (state?.items) setItems(state.items)
    axios.get('/users/addresses').then(res => {
      if (res.success) {
        const list = res.data || []
        setAddresses(list)
        const def = list.find(a => a.is_default) || list[0]
        if (def) setSelectedAddr(def)
      }
    }).catch(e => console.error(e))
  }, [state])

  const total = items.reduce((sum, i) => sum + parseFloat(i.price) * (i.quantity || 1), 0)
  const shipping = 0

  const placeOrder = async () => {
    if (!selectedAddr) { alert('请选择收货地址'); return }
    setPlacing(true)
    try {
      const res = await axios.post('/orders', {
        items: items.map(i => ({ product_id: i.product_id, quantity: i.quantity || 1 })),
        address_id: selectedAddr.id,
        payment_method: payment,
      })
      if (res.success) {
        navigate(`/user/order/${res.data.order_id}`, { replace: true })
      } else {
        alert(res.message || '下单失败')
      }
    } catch (e) { console.error(e); alert('下单失败') }
    finally { setPlacing(false) }
  }

  return (
    <div className="p-4 page-enter">
      {/* Address */}
      <div className="mb-4">
        <h2 className="text-xs text-gray-500 mb-2 font-medium">收货地址</h2>
        <button onClick={() => setShowAddr(true)} className="w-full glass-card p-4 text-left hover:border-primary/50 transition-colors">
          {selectedAddr ? (
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-white text-sm font-medium">{selectedAddr.name}</span>
                <span className="text-gray-500 text-xs">{selectedAddr.phone}</span>
                {selectedAddr.is_default && <span className="badge badge-primary text-xs">默认</span>}
              </div>
              <p className="text-gray-500 text-xs">{[selectedAddr.province, selectedAddr.city, selectedAddr.district, selectedAddr.detail].filter(Boolean).join(' ')}</p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">点击选择收货地址</p>
          )}
        </button>
      </div>

      {/* Items */}
      <div className="mb-4">
        <h2 className="text-xs text-gray-500 mb-2 font-medium">商品清单</h2>
        <div className="glass-card divide-y divide-dark-700">
          {items.map((item, i) => {
            const images = typeof item.images === 'string' ? JSON.parse(item.images || '[]') : (item.images || [])
            return (
              <div key={i} className="p-3 flex gap-3">
                <div className="w-16 h-16 rounded-xl bg-dark-700 overflow-hidden flex-shrink-0">
                  {images[0] ? <img src={images[0]} className="w-full h-full object-cover" alt={item.name} /> :
                   <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">无图</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-xs line-clamp-2">{item.product_name || item.name}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-primary font-bold text-sm">${item.price}</span>
                    <span className="text-gray-500 text-xs">x{item.quantity || 1}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Payment */}
      <div className="mb-4">
        <h2 className="text-xs text-gray-500 mb-2 font-medium">支付方式</h2>
        <div className="space-y-2">
          {PAYMENT_METHODS.map(m => (
            <button key={m.id} onClick={() => setPayment(m.id)}
              className={`w-full glass-card p-3 flex items-center gap-3 transition-colors ${payment === m.id ? 'border border-primary/50' : ''}`}>
              <span className={`text-xl ${m.color}`}>{m.symbol}</span>
              <div className="flex-1 text-left">
                <p className="text-white text-sm">{m.name}</p>
                <p className="text-gray-500 text-xs">{m.desc}</p>
              </div>
              {payment === m.id && <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center"><div className="w-2 h-2 bg-white rounded-full" /></div>}
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="glass-card p-4 mb-24 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">商品金额</span>
          <span className="text-white">${total.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">运费</span>
          <span className="text-white">{shipping === 0 ? '免运费' : `$${shipping}`}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-dark-700">
          <span className="text-white font-medium">合计</span>
          <span className="text-primary font-bold text-lg">${total.toFixed(2)}</span>
        </div>
      </div>

      {/* Place order */}
      <div className="fixed bottom-16 left-0 right-0 glass-card border-t border-dark-700 p-4 flex items-center gap-3">
        <div className="flex-1">
          <p className="text-xs text-gray-500">实付款</p>
          <p className="text-primary font-bold text-lg">${total.toFixed(2)}</p>
        </div>
        <button onClick={placeOrder} disabled={placing || items.length === 0 || !selectedAddr}
          className="btn-primary px-6 py-3 text-sm flex items-center gap-2">
          {placing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
          {placing ? '提交中...' : '提交订单'}
        </button>
      </div>

      {/* Address picker */}
      {showAddr && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50">
          <div className="bg-dark-800 w-full rounded-t-2xl p-6 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold">选择地址</h3>
              <button onClick={() => setShowAddr(false)} className="text-gray-500 text-sm">关闭</button>
            </div>
            <div className="space-y-2">
              {addresses.map(addr => (
                <button key={addr.id} onClick={() => { setSelectedAddr(addr); setShowAddr(false) }}
                  className={`w-full glass-card p-3 text-left ${selectedAddr?.id === addr.id ? 'border border-primary/50' : ''}`}>
                  <p className="text-white text-sm">{addr.name} · {addr.phone}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{[addr.province, addr.city, addr.district, addr.detail].filter(Boolean).join(' ')}</p>
                </button>
              ))}
              <button onClick={() => navigate('/user/addresses')} className="w-full glass-card p-3 text-center text-primary text-sm">管理地址</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
