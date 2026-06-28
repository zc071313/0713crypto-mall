import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Shield, Globe, Store, ChevronRight, Wallet, Zap } from 'lucide-react'
import { axios, useStore } from '../store'
import ProductCard from '../components/ProductCard'

const features = [
  { icon: <Shield size={24} />, title: '链上安全', desc: '银行级加密，保障每一笔交易安全' },
  { icon: <Globe size={24} />, title: '全球流通', desc: '支持 USDT/ETH/BTC 等主流加密货币' },
]

export default function Landing() {
  const { isAuthenticated, user } = useStore()
  const [featured, setFeatured] = useState([])
  const [banners, setBanners] = useState([])
  const [activeBanner, setActiveBanner] = useState(0)

  useEffect(() => {
    // Redirect if logged in
    if (isAuthenticated && user) {
      if (user.role === 'admin') window.location.href = '/admin'
      else if (user.role === 'merchant') window.location.href = '/merchant'
      else window.location.href = '/user'
    }

    // Load data
    axios.get('/products?is_featured=1').then(res => {
      if (res.success) setFeatured(res.data?.products || [])
    }).catch(() => {})

    axios.get('/banners').then(res => {
      if (res.success) setBanners(res.data || [])
    }).catch(() => {})

    // Banner auto-scroll
    const timer = setInterval(() => {
      setActiveBanner(prev => (prev + 1) % (banners.length || 1))
    }, 4000)
    return () => clearInterval(timer)
  }, [isAuthenticated, user, banners.length])

  return (
    <div className="min-h-screen bg-dark-900 overflow-x-hidden">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-dark-900/95 backdrop-blur-lg border-b border-dark-700">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-crypto flex items-center justify-center">
              <span className="text-lg">💎</span>
            </div>
            <span className="font-orbitron text-lg font-bold">
              <span className="text-primary">Crypto</span>
              <span className="text-crypto">Mall</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-4 py-1.5 text-sm text-gray-400 hover:text-white transition-colors">登录</Link>
            <Link to="/register" className="px-4 py-1.5 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors">
              注册
            </Link>
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      {banners.length > 0 && (
        <div className="max-w-md mx-auto px-4 pt-4">
          <div className="relative h-44 rounded-2xl overflow-hidden">
            <div className="flex transition-transform duration-500 h-full" style={{ transform: `translateX(-${activeBanner * 100}%)` }}>
              {banners.map((b, i) => (
                <div key={i} className="min-w-full h-full relative flex-shrink-0">
                  <img src={b.image} alt={b.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-r from-dark-900/80 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-white font-bold text-lg">{b.title}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
              {banners.map((_, i) => (
                <button key={i} onClick={() => setActiveBanner(i)} className={`w-1.5 h-1.5 rounded-full transition-all ${i === activeBanner ? 'bg-white w-4' : 'bg-white/40'}`} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quick entry - 商家入驻 */}
      <div className="max-w-md mx-auto px-4 pt-6">
        <div className="flex gap-3 mb-6">
          <Link to="/register?role=merchant" className="flex-1 glass-card p-4 flex items-center gap-3 hover:border-crypto/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-crypto/20 flex items-center justify-center">
              <Store size={20} className="text-crypto" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium text-sm">商家入驻</p>
              <p className="text-gray-500 text-xs">开启加密生意</p>
            </div>
            <ChevronRight size={16} className="text-gray-600" />
          </Link>
        </div>
      </div>

      {/* Featured Products */}
      {featured.length > 0 && (
        <div className="max-w-md mx-auto px-4 mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-white font-bold text-base">🔥 热销推荐</h2>
            <Link to="/register" className="text-primary text-sm hover:text-primary-light">查看更多 →</Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {featured.slice(0, 4).map(p => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Features */}
      <div className="max-w-md mx-auto px-4 mb-6">
        <div className="grid grid-cols-2 gap-3">
          {features.map((f, i) => (
            <div key={i} className="glass-card p-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3 text-primary">
                {f.icon}
              </div>
              <h3 className="text-white font-medium text-sm mb-1">{f.title}</h3>
              <p className="text-gray-500 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="max-w-md mx-auto px-4 mb-20">
        <div className="gradient-border glass-card p-6 text-center">
          <Wallet size={32} className="mx-auto mb-3 text-primary" />
          <h3 className="text-white font-bold text-lg mb-2">准备好开始 Web3 购物了吗？</h3>
          <p className="text-gray-500 text-sm mb-4">无需信用卡，用加密货币即刻购买全球商品</p>
          <Link to="/register" className="btn-crypto inline-flex items-center gap-2">
            <Zap size={18} /> 立即开始
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-dark-700 py-6 text-center">
        <p className="text-gray-600 text-xs">
          <span className="font-orbitron text-primary">Crypto</span>
          <span className="font-orbitron text-crypto">Mall</span>
          {' '}© 2024 · 加密购物商城
        </p>
        <p className="text-gray-700 text-xs mt-1">Powered by Blockchain · Decentralized Commerce</p>
      </div>
    </div>
  )
}
