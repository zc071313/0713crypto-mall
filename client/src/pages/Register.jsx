import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck, Store, User } from 'lucide-react'
import { axios, useStore } from '../store'

export default function Register() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [role, setRole] = useState('user')
  const [referralCode, setReferralCode] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setAuth } = useStore()
  const navigate = useNavigate()

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!email || !password || password.length < 6) return
    setLoading(true)
    setError('')
    try {
      const res = await axios.post('/auth/register', {
        email, password, nickname: nickname || email.split('@')[0], role, referral_code: referralCode || undefined
      })
      if (res.success) {
        setAuth(res.data.token, res.data.user)
        if (role === 'merchant') navigate('/merchant')
        else navigate('/user')
      }
    } catch (err) {
      setError(err.message || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-1/4 -right-10 w-64 h-64 bg-crypto/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/3 -left-10 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="font-orbitron text-primary font-bold text-2xl">Crypto</span>
            <span className="font-orbitron text-crypto font-bold text-2xl">Mall</span>
          </div>
          <h2 className="text-white font-bold text-xl">创建账户</h2>
          <p className="text-gray-500 text-sm mt-1">加入 Web3 购物新时代</p>
        </div>

        {/* Role selection */}
        <div className="flex gap-3 mb-6">
          <button
            type="button"
            onClick={() => setRole('user')}
            className={`flex-1 p-4 rounded-xl border transition-all ${role === 'user' ? 'border-primary bg-primary/10' : 'border-dark-600 bg-dark-800'}`}
          >
            <User size={24} className={`mx-auto mb-2 ${role === 'user' ? 'text-primary' : 'text-gray-500'}`} />
            <p className={`text-sm font-medium ${role === 'user' ? 'text-white' : 'text-gray-400'}`}>我是买家</p>
            <p className="text-xs text-gray-500 mt-0.5">浏览购物</p>
          </button>
          <button
            type="button"
            onClick={() => setRole('merchant')}
            className={`flex-1 p-4 rounded-xl border transition-all ${role === 'merchant' ? 'border-crypto bg-crypto/10' : 'border-dark-600 bg-dark-800'}`}
          >
            <Store size={24} className={`mx-auto mb-2 ${role === 'merchant' ? 'text-crypto' : 'text-gray-500'}`} />
            <p className={`text-sm font-medium ${role === 'merchant' ? 'text-white' : 'text-gray-400'}`}>我是商家</p>
            <p className="text-xs text-gray-500 mt-0.5">开店经营</p>
          </button>
        </div>

        <form onSubmit={handleRegister} className="glass-card p-6 space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">邮箱</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary outline-none transition-all" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">昵称</label>
            <input type="text" value={nickname} onChange={e => setNickname(e.target.value)} placeholder={role === 'merchant' ? '店铺名称' : '您的昵称'}
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary outline-none transition-all" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">密码（至少6位）</label>
            <div className="relative">
              <input type={showPwd ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary outline-none transition-all pr-12" />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">推荐码（可选）</label>
            <input type="text" value={referralCode} onChange={e => setReferralCode(e.target.value)} placeholder="CMXXXXXX"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary outline-none transition-all" />
          </div>

          {error && <div className="bg-danger/10 border border-danger/30 rounded-xl p-3 text-danger text-sm">{error}</div>}

          <button type="submit" disabled={loading || !email || !password} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><ShieldCheck size={18} /> 创建账户</>}
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          已有账户？<Link to="/login" className="text-primary hover:text-primary-light font-medium">立即登录</Link>
        </p>

        <p className="text-center text-gray-600 text-xs mt-4 flex items-center justify-center gap-1">
          <ShieldCheck size={12} className="text-crypto" /> 您的数据受到端到端加密保护
        </p>
      </div>
    </div>
  )
}
