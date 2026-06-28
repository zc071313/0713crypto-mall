import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function MerchantWithdraw() {
  const [balance, setBalance] = useState(0)
  const [amount, setAmount] = useState('')
  const [address, setAddress] = useState('')
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([
      axios.get('/finance/balance').catch(() => ({ success: true, data: { balance: 0 } })),
      axios.get('/finance/withdraw/history').catch(() => ({ success: true, data: [] })),
    ]).then(([f, r]) => {
      if (f.success) setBalance(parseFloat(f.data?.balance || 0))
      if (r.success) setRecords(r.data || [])
    }).catch(e => console.error(e))
    .finally(() => setLoading(false))
  }, [])

  const submit = async () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0 || amt > balance) return
    if (!address.trim()) return
    setSubmitting(true)
    try {
      await axios.post('/finance/withdraw', { amount: amt, to_address: address })
      setAmount('')
      setAddress('')
      alert('提现申请已提交')
    } catch (e) { console.error(e) }
    finally { setSubmitting(false) }
  }

  const statusMap = {
    pending: { label: '处理中', color: 'badge-amber' },
    processing: { label: '处理中', color: 'badge-primary' },
    completed: { label: '已完成', color: 'badge-crypto' },
    rejected: { label: '已拒绝', color: 'badge-danger' },
  }

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">提现</h1>

      <div className="gradient-border glass-card p-5 mb-6 text-center">
        <p className="text-xs text-gray-500 mb-1">可提现余额</p>
        <p className="text-3xl font-bold text-crypto">${balance.toFixed(2)}</p>
      </div>

      <div className="glass-card p-5 mb-6 space-y-4">
        <h3 className="text-white font-medium text-sm">申请提现</h3>
        <div>
          <label className="text-xs text-gray-400 mb-1.5 block">提现金额 (USDT)</label>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00"
            className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-3 text-white text-lg outline-none focus:border-primary text-center" />
          <button onClick={() => setAmount(balance.toString())} className="text-xs text-primary mt-1.5">全部提取</button>
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1.5 block">接收地址 (TRC-20)</label>
          <input value={address} onChange={e => setAddress(e.target.value)} placeholder="请输入 USDT-TRC20 地址"
            className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary font-mono" />
        </div>
        <div className="bg-dark-700/50 rounded-xl p-3 text-xs text-gray-500">
          <p>• 最低提现金额：10 USDT</p>
          <p>• 提现手续费：1%</p>
          <p>• 到账时间：1-3 个工作日</p>
        </div>
        <button onClick={submit} disabled={submitting || !amount || !address}
          className={`w-full py-3 rounded-xl text-sm font-medium transition-all ${submitting || !amount || !address ? 'bg-dark-700 text-gray-600' : 'btn-primary'}`}>
          {submitting ? '提交中...' : `确认提现${amount ? ` (手续费 ${(parseFloat(amount || 0) * 0.01).toFixed(2)} USDT)` : ''}`}
        </button>
      </div>

      <h2 className="text-white font-medium text-sm mb-3">提现记录</h2>
      <div className="glass-card overflow-hidden">
        {records.length === 0 ? <div className="p-8 text-center text-gray-500 text-sm">暂无记录</div> :
         records.map(r => (
          <div key={r.id} className="p-4 border-b border-dark-700/50 flex items-center justify-between">
            <div>
              <p className="text-white font-medium text-sm">${r.amount}</p>
              <p className="text-gray-500 text-xs mt-0.5">{r.created_at?.replace('T', ' ').split('.')[0]}</p>
            </div>
            <span className={`badge ${statusMap[r.status]?.color || ''}`}>{statusMap[r.status]?.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
