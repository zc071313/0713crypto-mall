import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function AdminSettings() {
  const [config, setConfig] = useState({
    platform_commission_rate: '3',
    platform_name: 'CryptoMall',
    platform_fee_withdraw_rate: '1',
    min_withdraw_amount: '10',
    token_expiry: '168',
  })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    axios.get('/admin/config').then(res => { if (res.success) setConfig(res.data) }).catch(e => console.error(e))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await axios.put('/admin/config', config)
      setMsg('✅ 配置已保存')
    } catch (e) { setMsg('❌ 保存失败') }
    finally { setSaving(false) }
    setTimeout(() => setMsg(''), 3000)
  }

  const fields = [
    { key: 'platform_name', label: '平台名称', type: 'text' },
    { key: 'platform_commission_rate', label: '平台抽成比例 (%)', type: 'number' },
    { key: 'platform_fee_withdraw_rate', label: '提现手续费率 (%)', type: 'number' },
    { key: 'min_withdraw_amount', label: '最低提现金额 (USDT)', type: 'number' },
    { key: 'token_expiry', label: 'Token 有效期 (小时)', type: 'number' },
  ]

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">系统设置</h1>
      <div className="glass-card p-6 space-y-5">
        <h3 className="text-white font-medium text-sm border-b border-dark-700 pb-2">平台配置</h3>
        {fields.map(({ key, label, type }) => (
          <div key={key} className="flex items-center justify-between">
            <label className="text-sm text-gray-400">{label}</label>
            <input type={type} value={config[key] || ''} onChange={e => setConfig({ ...config, [key]: e.target.value })}
              className="w-40 bg-dark-700 border border-dark-600 rounded-xl px-3 py-2 text-white text-sm text-right outline-none focus:border-primary transition-all" />
          </div>
        ))}
        {msg && <div className="bg-dark-700/50 rounded-xl p-3 text-sm text-gray-300">{msg}</div>}
        <button onClick={handleSave} disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
          {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : '保存配置'}
        </button>
      </div>
      <div className="glass-card p-6 mt-4">
        <h3 className="text-white font-medium text-sm mb-3">系统信息</h3>
        <div className="space-y-2 text-xs text-gray-500">
          <p>CryptoMall · 加密货币购物商城</p>
          <p>Powered by Blockchain · Express · SQLite · React</p>
        </div>
      </div>
    </div>
  )
}
