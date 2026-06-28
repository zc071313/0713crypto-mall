import React, { useEffect, useState } from 'react'
import { axios } from '../../store'
import { TrendingUp, DollarSign, ShoppingBag, Users, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react'

const statusMap = {
  pending: { label: '待处理', color: 'badge-amber' },
  processing: { label: '处理中', color: 'badge-primary' },
  completed: { label: '已完成', color: 'badge-crypto' },
  rejected: { label: '已拒绝', color: 'badge-danger' },
}

const TABS = [
  { id: 'overview', label: '概览' },
  { id: 'transactions', label: '交易记录' },
  { id: 'withdrawals', label: '提现审核' },
]

export default function AdminFinance() {
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [withdrawals, setWithdrawals] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (tab === 'overview') loadStats()
    if (tab === 'transactions') loadTransactions()
    if (tab === 'withdrawals') loadWithdrawals()
  }, [tab])

  const loadStats = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/admin/stats')
      if (res.data.success) {
        setStats(res.data.data)
      }
    } catch (err) {
      console.error('加载统计数据失败', err)
    }
    setLoading(false)
  }

  const loadTransactions = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/admin/transactions')
      if (res.data.success) {
        setTransactions(res.data.data || [])
      }
    } catch (err) {
      console.error('加载交易记录失败', err)
    }
    setLoading(false)
  }

  const loadWithdrawals = async () => {
    setLoading(true)
    try {
      const res = await axios.get('/admin/withdrawals')
      if (res.data.success) {
        setWithdrawals(res.data.data || [])
      }
    } catch (err) {
      console.error('加载提现申请失败', err)
    }
    setLoading(false)
  }

  const handleWithdrawalAction = async (id, action) => {
    if (!confirm(`确认${action === 'approve' ? '通过' : '拒绝'}此提现申请？`)) return
    try {
      const res = await axios.post(`/admin/withdrawals/${id}/${action}`)
      if (res.data.success) {
        alert('操作成功')
        loadWithdrawals()
      } else {
        alert(res.data.message || '操作失败')
      }
    } catch (err) {
      alert(err.response?.data?.message || '操作失败')
    }
  }

  if (loading && !stats && !transactions.length && !withdrawals.length) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-400">加载中...</div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">财务管理</h1>
        <p className="text-gray-400 text-sm mt-1">平台财务概览与资金流水</p>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
              tab === t.id
                ? 'bg-crypto text-black'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={<DollarSign size={20} />}
              label="平台总成交"
              value={`¥${stats.totalRevenue || 0}`}
              trend="+12.5%"
              trendUp
            />
            <StatCard
              icon={<TrendingUp size={20} />}
              label="平台利润"
              value={`¥${stats.totalProfit || 0}`}
              trend="+8.3%"
              trendUp
            />
            <StatCard
              icon={<Wallet size={20} />}
              label="待提现"
              value={`¥${stats.pendingWithdraw || 0}`}
            />
            <StatCard
              icon={<Users size={20} />}
              label="活跃商家"
              value={stats.activeMerchants || 0}
            />
          </div>

          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-white mb-4">最近7天交易额</h2>
            <div className="h-48 flex items-end gap-2">
              {(stats.weeklyData || []).map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-crypto/60 rounded-t"
                    style={{ height: `${(d.amount / (stats.maxWeekly || 1)) * 100}%` }}
                  />
                  <span className="text-xs text-gray-500">{d.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-white/5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">交易记录</h2>
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="bg-gray-800 text-white text-sm rounded px-3 py-1"
            >
              <option value="all">全部</option>
              <option value="pending">待处理</option>
              <option value="completed">已完成</option>
            </select>
          </div>
          {transactions.length === 0 ? (
            <div className="p-12 text-center text-gray-500">暂无交易记录</div>
          ) : (
            <div className="divide-y divide-white/5">
              {transactions.map(t => (
                <div key={t.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{t.order_id || t.id}</p>
                    <p className="text-gray-500 text-sm">{t.created_at}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-crypto font-semibold">¥{t.amount}</p>
                    <span className="text-xs px-2 py-0.5 rounded bg-gray-700 text-gray-300">
                      {t.status || '已完成'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'withdrawals' && (
        <div className="glass-card overflow-hidden">
          <div className="p-4 border-b border-white/5">
            <h2 className="text-lg font-semibold text-white">提现审核</h2>
          </div>
          {withdrawals.length === 0 ? (
            <div className="p-12 text-center text-gray-500">暂无提现申请</div>
          ) : (
            <div className="divide-y divide-white/5">
              {withdrawals.map(w => (
                <div key={w.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{w.user_email}</p>
                    <p className="text-gray-500 text-sm">{w.created_at}</p>
                    <p className="text-gray-400 text-xs mt-1">钱包: {w.wallet_address}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-crypto font-semibold">¥{w.amount}</span>
                    {w.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleWithdrawalAction(w.id, 'approve')}
                          className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-500"
                        >
                          通过
                        </button>
                        <button
                          onClick={() => handleWithdrawalAction(w.id, 'reject')}
                          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-500"
                        >
                          拒绝
                        </button>
                      </>
                    )}
                    {w.status !== 'pending' && (
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        statusMap[w.status]?.color || 'bg-gray-700 text-gray-300'
                      }`}>
                        {statusMap[w.status]?.label || w.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, trend, trendUp }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-gray-400">{icon}</div>
        {trend && (
          <span className={`text-xs flex items-center gap-1 ${
            trendUp ? 'text-green-400' : 'text-red-400'
          }`}>
            {trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {trend}
          </span>
        )}
      </div>
      <p className="text-gray-400 text-sm">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
    </div>
  )
}
