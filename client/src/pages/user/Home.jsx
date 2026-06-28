import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const CATEGORIES = [
  { id: 1, name: '手机数码', emoji: '📱' },
  { id: 2, name: '电脑办公', emoji: '💻' },
  { id: 3, name: '潮流服饰', emoji: '👕' },
  { id: 4, name: '运动户外', emoji: '⚽' },
  { id: 5, name: '美妆护肤', emoji: '💄' },
  { id: 6, name: '食品生鲜', emoji: '🍎' },
  { id: 7, name: '图书音像', emoji: '📚' },
  { id: 8, name: '奢品钟表', emoji: '⌚' },
]

export default function Home() {
  const [banners, setBanners] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      axios.get('/banners').catch(() => ({ success: true, data: [] })),
      axios.get('/products?limit=20').catch(() => ({ success: true, data: { products: [] } })),
    ]).then(([b, p]) => {
      if (b.success) setBanners(b.data || [])
      if (p.success) setProducts(p.data.products || [])
    }).catch(e => console.error(e))
    .finally(() => setLoading(false))
  }, [])

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-xs">欢迎来到</p>
          <h1 className="text-white font-bold text-lg">CryptoMall</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate('/user/search')} className="w-9 h-9 bg-dark-700 rounded-xl flex items-center justify-center text-gray-400 hover:bg-dark-600 transition-colors">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          </button>
          <div className="w-9 h-9 bg-primary/20 rounded-xl flex items-center justify-center text-primary text-sm font-bold">
            {localStorage.getItem('user_nickname')?.[0]?.toUpperCase() || 'U'}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="px-4 py-3">
        <div className="grid grid-cols-4 gap-3">
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => navigate(`/user/category/${c.id}`)}
              className="flex flex-col items-center gap-1.5 p-2">
              <div className="w-11 h-11 bg-dark-700 rounded-xl flex items-center justify-center text-lg">{c.emoji}</div>
              <span className="text-gray-400 text-xs">{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Banners */}
      {banners.length > 0 && (
        <div className="px-4 mb-4">
          <div className="glass-card overflow-hidden">
            <img src={banners[0].image} className="w-full h-36 object-cover" alt={banners[0].title}
              onClick={() => banners[0].link && navigate(banners[0].link)} />
          </div>
        </div>
      )}

      {/* Products */}
      <div className="px-4 pb-24">
        <h2 className="text-white font-medium text-sm mb-3">热门商品</h2>
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1,2,3,4].map(i => <div key={i} className="h-52 rounded-xl shimmer" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {products.map(p => {
              const images = typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || [])
              return (
                <div key={p.id} className="glass-card overflow-hidden cursor-pointer" onClick={() => navigate(`/user/product/${p.id}`)}>
                  <div className="h-36 bg-dark-700 overflow-hidden">
                    {images[0] ? <img src={images[0]} className="w-full h-full object-cover" alt={p.name} /> :
                     <div className="w-full h-full flex items-center justify-center text-gray-600 text-xs">无图</div>}
                  </div>
                  <div className="p-2.5">
                    <p className="text-white text-xs line-clamp-2">{p.name}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-primary font-bold text-sm">${p.price}</span>
                      {p.stock > 0 ? <span className="text-gray-600 text-xs">有货</span> : <span className="text-danger text-xs">缺货</span>}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
