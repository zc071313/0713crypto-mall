import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle, XCircle, Clock, Package } from 'lucide-react'
import { axios } from '../../store'

const TABS = [
  { id: 'pending', label: '待审核' },
  { id: 'approved', label: '已通过' },
  { id: 'rejected', label: '已拒绝' },
  { id: 'online', label: '销售中' },
  { id: 'offline', label: '已下架' },
]

export default function AdminProducts() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('pending')
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  const fetchProducts = () => {
    setLoading(true)
    axios.get(`/api/admin/products?status=${activeTab}&page=${page}&limit=20`).then(res => {
      if (res.data.success) {
        setProducts(res.data.data.list || [])
        setTotal(res.data.data.total || 0)
      }
    }).catch(e => console.error(e)).finally(() => setLoading(false))
  }

  useEffect(() => { fetchProducts() }, [activeTab, page])

  const handleAudit = async (id, action) => {
    if (!confirm(action === 'approve' ? '确认通过审核？' : '确认拒绝？')) return
    try {
      await axios.put(`/api/admin/products/${id}/audit`, { action })
      fetchProducts()
    } catch (e) { alert('操作失败') }
  }

  const handleToggle = async (id, currentStatus) => {
    try {
      await axios.put(`/api/admin/products/${id}/toggle`, { is_online: !currentStatus })
      fetchProducts()
    } catch (e) { alert('操作失败') }
  }

  return (
    <div className="page-enter px-4 pt-3 pb-8">
      <h1 className="text-white font-bold text-lg mb-4">商品审核</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => { setActiveTab(tab.id); setPage(1) }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${activeTab === tab.id ? 'bg-crypto text-dark-900' : 'bg-dark-800 text-gray-400 hover:text-white'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 rounded-xl shimmer" />)}</div>
      ) : products.length === 0 ? (
        <div className="text-center text-gray-500 py-12">暂无商品</div>
      ) : (
        <div className="space-y-3">
          {products.map(p => (
            <div key={p.id} className="glass-card p-4 flex gap-3">
              <img src={p.images?.[0] || '/placeholder.png'} className="w-16 h-16 rounded-lg object-cover bg-dark-800" />
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{p.name}</p>
                <p className="text-gray-500 text-xs mt-0.5">店铺：{p.shop_name || '未知'}</p>
                <p className="text-crypto text-sm font-bold mt-1">${p.price}</p>
              </div>
              <div className="flex flex-col gap-2">
                {activeTab === 'pending' ? (
                  <>
                    <button onClick={() => handleAudit(p.id, 'approve')} className="p-1.5 bg-green-500/10 rounded-lg"><CheckCircle size={16} className="text-green-400" /></button>
                    <button onClick={() => handleAudit(p.id, 'reject')} className="p-1.5 bg-red-500/10 rounded-lg"><XCircle size={16} className="text-red-400" /></button>
                  </>
                ) : activeTab === 'online' ? (
                  <button onClick={() => handleToggle(p.id, true)} className="p-1.5 bg-amber-500/10 rounded-lg"><Clock size={16} className="text-amber-400" /></button>
                ) : activeTab === 'offline' ? (
                  <button onClick={() => handleToggle(p.id, false)} className="p-1.5 bg-crypto/10 rounded-lg"><Package size={16} className="text-crypto" /></button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex justify-center gap-2 mt-4">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 bg-dark-800 rounded-lg text-xs disabled:opacity-30">上一页</button>
          <span className="text-gray-400 text-xs flex items-center">第{page}页</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= total} className="px-3 py-1.5 bg-dark-800 rounded-lg text-xs disabled:opacity-30">下一页</button>
        </div>
      )}
    </div>
  )
}
