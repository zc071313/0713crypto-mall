import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function AdminMerchants() {
  const [merchants, setMerchants] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(null)

  useEffect(() => {
    const url = status ? `/admin/merchants?status=${status}` : '/admin/merchants'
    axios.get(url).then(res => { if (res.success) setMerchants(res.data.merchants || []) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [status])

  const verify = async (id, newStatus) => {
    await axios.put(`/admin/merchants/${id}/verify`, { status: newStatus, reject_reason: rejectReason }).catch(e => console.error(e))
    setMerchants(prev => prev.map(m => m.shop_id === id ? { ...m, status: newStatus, reject_reason: rejectReason } : m))
    setShowReject(null)
    setRejectReason('')
  }

  const toggleFreeze = async (shopId, userId, currentStatus) => {
    const freeze = currentStatus !== 'frozen'
    if (freeze && !confirm('确定要冻结该商家吗？冻结后该商家将无法使用任何功能。')) return
    await axios.put(`/admin/merchants/${shopId}/freeze`, { freeze })
    setMerchants(prev => prev.map(m => m.shop_id === shopId ? { ...m, user_status: freeze ? 'frozen' : 'active' } : m))
  }

  const deleteMerchant = async (shopId, shopName) => {
    if (!confirm(`确定要删除商家「${shopName}」吗？\n\n将删除该店铺及其所有商品、财务记录。\n用户将降级为普通用户。\n\n此操作不可撤销！`)) return
    await axios.delete(`/admin/merchants/${shopId}`)
    setMerchants(prev => prev.filter(m => m.shop_id !== shopId))
  }

  const statusMap = {
    pending: { label: '待审核', color: 'badge-amber' },
    approved: { label: '已通过', color: 'badge-crypto' },
    rejected: { label: '已拒绝', color: 'badge-danger' },
    disabled: { label: '已禁用', color: 'badge-danger' },
  }

  const tabs = [
    { id: '', label: '全部' },
    { id: 'pending', label: '待审核' },
    { id: 'approved', label: '已通过' },
    { id: 'rejected', label: '已拒绝' },
  ]

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">商家管理</h1>

      <div className="flex gap-2 mb-4">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setStatus(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm transition-colors ${status === tab.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400 hover:bg-dark-600'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs border-b border-dark-700">
              <th className="text-left p-4 font-medium">商家信息</th>
              <th className="text-left p-4 font-medium">联系方式</th>
              <th className="text-center p-4 font-medium">商品数</th>
              <th className="text-center p-4 font-medium">状态</th>
              <th className="text-center p-4 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? [1,2,3].map(i => <tr key={i}><td colSpan={5} className="p-4"><div className="h-10 rounded-lg shimmer" /></td></tr>) :
             merchants.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-gray-500">暂无数据</td></tr> :
             merchants.map(m => (
              <tr key={m.id} className="border-b border-dark-700/50 hover:bg-dark-700/30">
                <td className="p-4">
                  <p className="text-white font-medium">{m.shop_name}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{m.email}</p>
                  {m.reject_reason && <p className="text-danger text-xs mt-1">拒绝：{m.reject_reason}</p>}
                </td>
                <td className="p-4 text-gray-400 text-xs">{m.phone || '-'}</td>
                <td className="p-4 text-center text-gray-300">{m.product_count || 0}</td>
                <td className="p-4 text-center"><span className={`badge ${statusMap[m.status]?.color || ''}`}>{statusMap[m.status]?.label || m.status}</span></td>
                <td className="p-4 text-center">
                  {m.status === 'pending' && (
                    <div className="flex justify-center gap-2">
                      <button onClick={() => verify(m.shop_id, 'approved')} className="px-3 py-1 bg-crypto/20 text-crypto text-xs rounded-lg hover:bg-crypto/30">通过</button>
                      <button onClick={() => setShowReject(m.shop_id)} className="px-3 py-1 bg-danger/20 text-danger text-xs rounded-lg hover:bg-danger/30">拒绝</button>
                    </div>
                  )}
                  {m.status !== 'pending' && (
                    <div className="flex justify-center gap-2">
                      <button onClick={() => toggleFreeze(m.shop_id, m.id, m.user_status)}
                        className={`px-3 py-1 text-xs rounded-lg ${m.user_status === 'frozen' ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' : 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30'}`}>
                        {m.user_status === 'frozen' ? '解冻' : '冻结'}
                      </button>
                      <button onClick={() => deleteMerchant(m.shop_id, m.shop_name)}
                        className="px-3 py-1 bg-danger/20 text-danger text-xs rounded-lg hover:bg-danger/30">删除</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showReject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass-card p-6 w-full max-w-sm">
            <h3 className="text-white font-bold mb-3">拒绝商家入驻</h3>
            <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="填写拒绝原因（选填）"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2 text-white text-sm outline-none focus:border-danger resize-none" rows={3} />
            <div className="flex gap-2 mt-3">
              <button onClick={() => setShowReject(null)} className="flex-1 py-2 border border-dark-600 text-gray-400 rounded-xl text-sm">取消</button>
              <button onClick={() => verify(showReject, 'rejected')} className="flex-1 py-2 bg-danger text-white rounded-xl text-sm">确认拒绝</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
