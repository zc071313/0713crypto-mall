import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Share2, Copy, Check, Gift, TrendingUp, Users } from 'lucide-react'
import { useStore } from '../../store'
import { useEffect, useState } from 'react'

export default function Promotion() {
  const { user } = useStore()
  const navigate = useNavigate()
  const referralCode = user?.referral_code || 'CMXXXXXX'
  const referralLink = `${window.location.origin}/register?ref=${referralCode}`

  const copyLink = () => {
    navigator.clipboard.writeText(referralLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const [copied, setCopied] = useState(false)
  const [stats] = useState({ orders: 0, commission: '0.00' })

  return (
    <div className="page-enter px-4 pt-4">
      <div className="gradient-border glass-card p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Gift size={24} className="text-crypto" />
          <h2 className="text-white font-bold text-lg">推广中心</h2>
        </div>
        <p className="text-gray-400 text-sm mb-4">分享您的专属链接，好友下单您享佣金奖励</p>

        {/* Referral code */}
        <div className="bg-dark-700 rounded-xl p-3 mb-3">
          <p className="text-xs text-gray-500 mb-1">您的推广码</p>
          <div className="flex items-center justify-between">
            <span className="font-mono text-primary font-bold text-lg tracking-wider">{referralCode}</span>
            <button onClick={() => { navigator.clipboard.writeText(referralCode); setCopied(true); setTimeout(() => setCopied(false), 2000) }} className="text-xs text-gray-400 hover:text-white flex items-center gap-1">
              {copied ? <><Check size={12} className="text-crypto" /> 已复制</> : <><Copy size={12} /> 复制</>}
            </button>
          </div>
        </div>

        {/* Link */}
        <div className="bg-dark-700 rounded-xl p-3 mb-4">
          <p className="text-xs text-gray-500 mb-1">推广链接</p>
          <p className="text-xs text-gray-400 font-mono truncate">{referralLink}</p>
        </div>

        <button onClick={copyLink} className="btn-primary w-full flex items-center justify-center gap-2 text-sm">
          <Share2 size={16} /> 复制并分享推广链接
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="glass-card p-4">
          <Users size={20} className="text-primary mb-2" />
          <p className="text-2xl font-bold text-white">{stats.orders}</p>
          <p className="text-xs text-gray-500 mt-1">推广订单数</p>
        </div>
        <div className="glass-card p-4">
          <TrendingUp size={20} className="text-crypto mb-2" />
          <p className="text-2xl font-bold price-gradient">{stats.commission}</p>
          <p className="text-xs text-gray-500 mt-1">累计佣金 (USDT)</p>
        </div>
      </div>

      {/* Rules */}
      <div className="glass-card p-4">
        <h3 className="text-white font-medium text-sm mb-3">推广规则</h3>
        <div className="space-y-2 text-xs text-gray-400">
          <p>1. 复制您的专属推广码或链接，分享给好友</p>
          <p>2. 好友通过您的链接注册并完成购买</p>
          <p>3. 订单完成后，您将获得订单金额的 <span className="text-crypto font-medium">5%</span> 作为佣金奖励</p>
          <p>4. 佣金直接打入您的钱包余额，可随时提现</p>
          <p>5. 推广佣金将在订单确认收货后结算</p>
        </div>
      </div>
    </div>
  )
}
