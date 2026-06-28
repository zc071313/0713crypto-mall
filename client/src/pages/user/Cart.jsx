import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { axios } from '../../store'

export default function Cart() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { fetchCart() }, [])

  const fetchCart = async () => {
    try {
      const res = await axios.get('/users/cart')
      if (res.success) setItems(res.data.items || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const updateQty = async (id, quantity) => {
    if (quantity < 1) return
    await axios.put(`/users/cart/${id}`, { quantity })
    setItems(prev => prev.map(i => i.id === id ? { ...i, quantity } : i))
  }

  const removeItem = async (id) => {
    await axios.delete(`/users/cart/${id}`)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  const total = items.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0)
  const selected = items.filter(i => i.selected)
  const selectedTotal = selected.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0)

  const toggleSelect = (id) => setItems(prev => prev.map(i => i.id === id ? { ...i, selected: !i.selected } : i))
  const selectAll = () => setItems(prev => prev.map(i => ({ ...i, selected: !selected.length || prev.every(i => i.selected) })))

  const handleCheckout = () => {
    if (selected.length === 0) return
    navigate('/user/checkout', { state: { items: selected } })
  }

  if (loading) return <div className="p-6 flex justify-center"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>

  if (items.length === 0) return (
    <div className="p-6 text-center">
      <p className="text-gray-500 mt-16 text-sm">购物车是空的</p>
      <button onClick={() => navigate('/user')} className="btn-primary mt-4 text-sm px-6">去逛逛</button>
    </div>
  )

  return (
    <div className="p-4 page-enter">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-white font-bold text-lg">购物车 ({items.length})</h1>
        <button onClick={selectAll} className="text-xs text-gray-500 hover:text-white">
          {selected.length === items.length ? '取消全选' : '全选'}
        </button>
      </div>

      <div className="space-y-3 mb-20">
        {items.map(item => {
          const images = typeof item.images === 'string' ? JSON.parse(item.images || '[]') : (item.images || [])
          return (
            <div key={item.id} className={`glass-card p-3 flex gap-3 ${item.selected ? 'border border-primary/30' : ''}`}>
              <div onClick={() => toggleSelect(item.id)} className="flex items-center">
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${item.selected ? 'border-primary bg-primary' : 'border-dark-500'}`}>
                  {item.selected && <div className="w-2 h-2 bg-white rounded-full" />}
                </div>
              </div>
              <div className="w-20 h-20 rounded-xl bg-dark-700 overflow-hidden flex-shrink-0" onClick={() => navigate(`/user/product/${item.product_id}`)}>
                {images[0] ? <img src={images[0]} className="w-full h-full object-cover" alt={item.name} /> :
                 <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">无图</div>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs line-clamp-2">{item.product_name || item.name}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-primary font-bold text-sm">${item.price}</span>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.id, item.quantity - 1)} className="w-6 h-6 bg-dark-700 rounded text-gray-400 text-xs hover:bg-dark-600">-</button>
                    <span className="text-white text-xs w-6 text-center">{item.quantity}</span>
                    <button onClick={() => updateQty(item.id, item.quantity + 1)} className="w-6 h-6 bg-dark-700 rounded text-gray-400 text-xs hover:bg-dark-600">+</button>
                    <button onClick={() => removeItem(item.id)} className="text-danger text-xs ml-1">删除</button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom bar */}
      <div className="fixed bottom-16 left-0 right-0 glass-card border-t border-dark-700 p-4 flex items-center gap-3">
        <div onClick={selectAll} className="flex items-center gap-2 flex-1">
          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${selected.length === items.length ? 'border-primary bg-primary' : 'border-dark-500'}`}>
            {selected.length === items.length && <div className="w-2 h-2 bg-white rounded-full" />}
          </div>
          <span className="text-xs text-gray-400">全选</span>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">合计</p>
          <p className="text-primary font-bold">${selectedTotal.toFixed(2)}</p>
        </div>
        <button onClick={handleCheckout} disabled={selected.length === 0}
          className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${selected.length > 0 ? 'btn-primary' : 'bg-dark-700 text-gray-600 cursor-not-allowed'}`}>
          结算({selected.length})
        </button>
      </div>
    </div>
  )
}
