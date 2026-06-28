import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function MerchantFinance() {
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      axios.get('/finance/balance').catch(() => ({ success: true, data: {} })),
      axios.get('/finance/logs').catch(() => ({ success: true, data: [] })),
    ]).then(([f, l]) => {
      if (f.success) setStats(f.data)
      if (l.success) setLogs(l.data || [])
    }).catch(e => console.error(e))
    .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">资金管理</h1>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 mb-4">
          {[1,2,3].map(i => <div key={i} className="h-24 rounded-xl shimmer" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="gradient-border glass-card p-4">
              <p className="text-xs text-gray-500 mb-1">账户余额</p>
              <p className="text-2xl font-bold text-crypto">${parseFloat(stats?.balance || 0).toFixed(2)}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-gray-500 mb-1">待结算</p>
              <p className="text-xl font-bold text-amber">${parseFloat(stats?.pendingBalance || 0).toFixed(2)}</p>
            </div>
          </div>
          <div className="glass-card p-4 mb-4">
            <p className="text-xs text-gray-500 mb-1">累计收入</p>
            <p className="text-xl font-bold text-white">${parseFloat(stats?.totalRevenue || 0).toFixed(2)}</p>
          </div>
        </>
      )}

      <h2 className="text-white font-medium text-sm mb-3">资金流水</h2>
      <div className="glass-card overflow-hidden">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">暂无记录</div>
        ) : (
          <div className="divide-y divide-dark-700">
            {logs.map(log => (
              <div key={log.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-white text-sm">{log.type_label || log.type}</p>
                  <p className="text-gray-500 text-xs">{log.created_at?.replace('T', ' ').split('.')[0]}</p>
                </div>
                <span className={`font-bold ${log.flow === 'in' ? 'text-crypto' : 'text-gray-400'}`}>
                  {log.flow === 'in' ? '+' : '-'}${log.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
