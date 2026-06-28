import React, { useState } from 'react'
import { Wallet as WalletIcon, Copy, Check, Eye, EyeOff, Shield, Zap } from 'lucide-react'
import { axios } from '../../store'

export default function WalletConnect() {
  const [address, setAddress] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [generated, setGenerated] = useState(null)
  const [showKey, setShowKey] = useState(false)

  const connect = async () => {
    if (!address) return
    setLoading(true)
    try {
      const res = await axios.post('/wallet/connect', { address })
      if (res.success) {
        setMsg('✅ 钱包地址绑定成功！')
        setTimeout(() => setMsg(''), 3000)
      }
    } catch (err) {
      setMsg('❌ ' + (err.message || '绑定失败'))
      setTimeout(() => setMsg(''), 3000)
    } finally {
      setLoading(false)
    }
  }

  const generateWallet = async () => {
    setLoading(true)
    try {
      const res = await axios.post('/wallet/generate')
      if (res.success) {
        setGenerated(res.data)
        setAddress(res.data.address)
        setMsg('⚠️ 演示钱包已生成（请勿存入真实资产！）')
        setTimeout(() => setMsg(''), 5000)
      }
    } catch (err) {
      setMsg('❌ ' + (err.message || '生成失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-enter px-4 pt-4 pb-8">
      <div className="text-center mb-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-crypto/20 to-primary/20 flex items-center justify-center mx-auto mb-3">
          <WalletIcon size={28} className="text-crypto" />
        </div>
        <h2 className="text-white font-bold text-lg">钱包管理</h2>
        <p className="text-gray-500 text-sm mt-1">绑定您的加密货币钱包地址</p>
      </div>

      {/* Wallet types */}
      <div className="glass-card p-4 mb-4">
        <div className="flex gap-2 mb-4">
          {['₮ USDT', 'Ξ ETH', '₿ BTC', '⧫ TRX'].map((s, i) => (
            <div key={i} className="flex-1 py-2 bg-dark-700 rounded-xl text-center text-xs text-gray-400">{s}</div>
          ))}
        </div>

        <label className="text-xs text-gray-500 mb-1 block">钱包地址 (TRC20)</label>
        <div className="relative">
          <input value={address} onChange={e => setAddress(e.target.value)} placeholder="0x... 或 T... 地址"
            className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white text-sm font-mono outline-none focus:border-primary transition-all pr-20" />
          {address && (
            <button onClick={() => setAddress('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
              <XIcon size={16} />
            </button>
          )}
        </div>
        <button onClick={connect} disabled={!address || loading} className="btn-crypto w-full mt-3 flex items-center justify-center gap-2">
          {loading ? <div className="w-4 h-4 border-2 border-dark-900/30 border-t-dark-900 rounded-full animate-spin" /> : <><Shield size={16} /> 绑定钱包</>}
        </button>
      </div>

      {msg && <div className="mb-4 bg-dark-800 border border-dark-600 rounded-xl p-3 text-sm text-gray-300">{msg}</div>}

      {/* Generate demo */}
      <div className="glass-card p-4 border border-amber/20 mb-4">
        <div className="flex items-center gap-2 mb-2">
          <Zap size={16} className="text-amber" />
          <h3 className="text-white text-sm font-medium">演示钱包</h3>
          <span className="badge badge-amber text-xs">仅供测试</span>
        </div>
        <p className="text-gray-500 text-xs mb-3">点击下方按钮生成一个演示用钱包（不涉及真实资产）</p>
        <button onClick={generateWallet} className="btn-outline w-full text-sm py-2 border-amber/30 text-amber hover:bg-amber/10">
          生成演示钱包
        </button>
        {generated && (
          <div className="mt-3 bg-dark-700 rounded-xl p-3 space-y-2">
            <div>
              <p className="text-xs text-gray-500">地址</p>
              <p className="text-xs text-crypto font-mono">{generated.address}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">私钥（请勿泄露）</p>
              <div className="flex items-center gap-2">
                <p className="text-xs text-gray-400 font-mono flex-1">{showKey ? generated.privateKey : '••••••••••••••••••••'}</p>
                <button onClick={() => setShowKey(!showKey)} className="text-gray-500 hover:text-white">
                  {showKey ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
                <button onClick={() => navigator.clipboard.writeText(generated.privateKey)} className="text-gray-500 hover:text-primary">
                  <Copy size={12} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="text-center text-gray-600 text-xs">🔒 您的钱包地址仅用于接收加密货币支付，不会与第三方共享</p>
    </div>
  )
}

function XIcon({ size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
}
