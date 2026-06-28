import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Shield, Zap } from 'lucide-react'
import { axios, useStore } from '../store'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setAuth } = useStore()
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!email || !password) return
    setLoading(true)
    setError('')
    try {
      const res = await axios.post('/auth/login', { email, password })
      if (res.success) {
        setAuth(res.data.user, res.data.token)
        const role = res.data.user.role
        if (role === 'admin') navigate('/admin')
        else navigate('/user')
      }
    } catch (err) {
      setError(err.message || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-dark-900 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/4 -left-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-crypto/10 rounded-full blur-3xl" />

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-crypto flex items-center justify-center">
              <span className="text-2xl">💎</span>
            </div>
          </div>
          <h1 className="font-orbitron text-2xl font-bold mb-1">
            <span className="text-primary">Crypto</span>
            <span className="text-crypto">Mall</span>
          </h1>
          <p className="text-gray-500 text-sm">加密货币安全购物平台</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="glass-card p-6 space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">密码</label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-dark-700 border border-dark-600 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all pr-12"
              />
              <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-danger/10 border border-danger/30 rounded-xl p-3 text-danger text-sm">
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || !email || !password} className="btn-primary w-full flex items-center justify-center gap-2">
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Zap size={18} /> 登录
              </>
            )}
          </button>
        </form>

        {/* Features */}
        <div className="flex items-center justify-center gap-6 mt-6 text-xs text-gray-500">
          <span className="flex items-center gap-1"><Shield size={12} className="text-crypto" /> 银行级加密</span>
          <span className="flex items-center gap-1"><Zap size={12} className="text-primary" /> 快速结算</span>
        </div>

        {/* Register link */}
        <p className="text-center text-gray-500 text-sm mt-6">
          还没有账户？{' '}
          <Link to="/register" className="text-primary hover:text-primary-light font-medium">立即注册</Link>
        </p>

        {/* Demo accounts */}
        <div className="mt-6 p-4 bg-dark-800 rounded-xl border border-dark-700">
          <p className="text-xs text-gray-500 mb-2 text-center">演示账号（可直接登录）</p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <button onClick={() => { setEmail('admin@cryptomall.io'); setPassword('admin123') }} className="bg-dark-700 hover:bg-dark-600 rounded-lg p-2 text-center transition-colors">
              <div className="text-primary font-medium">管理员</div>
              <div className="text-gray-500 truncate">admin@</div>
            </button>
            <button onClick={() => { setEmail('merchant@cryptomall.io'); setPassword('merchant123') }} className="bg-dark-700 hover:bg-dark-600 rounded-lg p-2 text-center transition-colors">
              <div className="text-crypto font-medium">商家</div>
              <div className="text-gray-500 truncate">merchant@</div>
            </button>
            <button onClick={() => { setEmail('user@cryptomall.io'); setPassword('user123') }} className="bg-dark-700 hover:bg-dark-600 rounded-lg p-2 text-center transition-colors">
              <div className="text-amber font-medium">用户</div>
              <div className="text-gray-500 truncate">user@</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
