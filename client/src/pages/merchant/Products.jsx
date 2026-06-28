import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Edit2 } from 'lucide-react'
import { axios } from '../../store'

const TABS = [
  { id: 'all', label: '全部' },
  { id: 'approved', label: '已通过' },
  { id: 'pending', label: '待审核' },
  { id: 'rejected', label: '已拒绝' },
]

export default function MerchantProducts() {
  const [tab, setTab] = useState('all')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const url = tab === 'all' ? '/products/merchant/list' : `/products/merchant/list?status=${tab}`
    axios.get(url).then(res => { if (res.success) setProducts(res.data.products || []) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [tab])

  const toggleOnline = async (id, currentOnline) => {
    await axios.put(`/products/${id}/status`, { status: currentOnline ? 'offline' : 'approved' }).catch(e => console.error(e))
    // 上架后 status 变为 pending（需重新审核），先乐观更新为 offline
    setProducts(prev => prev.map(p => p.id === id ? { ...p, status: currentOnline ? 'offline' : 'pending' } : p))
  }

  return (
    <div className="p-4 page-enter">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-white font-bold text-xl">商品管理</h1>
        <button onClick={() => navigate('/merchant/product/edit')} className="btn-primary text-sm flex items-center gap-1">
          <Plus size={16} /> 添加商品
        </button>
      </div>

      <div className="flex gap-1 overflow-x-auto mb-4 pb-1">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-colors ${tab === t.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? [1,2,3].map(i => <div key={i} className="h-24 rounded-xl shimmer" />) :
         products.length === 0 ? <div className="text-center py-16 text-gray-500 text-sm">暂无商品</div> :
         products.map(p => {
           const images = typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || [])
           return (
             <div key={p.id} className="glass-card p-3 flex gap-3">
               <div className="w-20 h-20 rounded-xl bg-dark-700 overflow-hidden flex-shrink-0">
                 {images[0] ? <img src={images[0]} className="w-full h-full object-cover" alt={p.name} /> :
                  <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">无图</div>}
               </div>
               <div className="flex-1 min-w-0">
                 <div className="flex items-start justify-between">
                   <div className="flex-1 min-w-0">
                     <p className="text-white text-sm line-clamp-1">{p.name}</p>
                     <p className="text-primary font-bold text-sm mt-0.5">${p.price}</p>
                     <p className="text-gray-600 text-xs mt-0.5">库存 {p.stock}</p>
                   </div>
                   <div className="flex flex-col items-end gap-1 ml-2">
                     <span className={`badge ${p.status === 'approved' ? 'badge-crypto' : p.status === 'pending' ? 'badge-amber' : 'badge-danger'}`}>
                       {p.status === 'approved' ? '已通过' : p.status === 'pending' ? '待审核' : '已拒绝'}
                     </span>
                   </div>
                 </div>
                 <div className="flex gap-2 mt-2">
                   <button onClick={() => navigate(`/merchant/product/edit/${p.id}`)}
                     className="flex-1 py-1.5 bg-dark-700 rounded-lg text-xs text-gray-400 hover:bg-dark-600 flex items-center justify-center gap-1">
                     <Edit2 size={12} /> 编辑
                   </button>
                   {p.status === 'approved' && (
                     <button onClick={() => toggleOnline(p.id, p.status === 'approved')}
                       className={`flex-1 py-1.5 rounded-lg text-xs ${p.status === 'approved' ? 'bg-danger/20 text-danger' : 'bg-crypto/20 text-crypto'}`}>
                       {p.status === 'approved' ? '下架' : '上架'}
                     </button>
                   )}
                 </div>
               </div>
             </div>
           )
         })}
      </div>
    </div>
  )
}
