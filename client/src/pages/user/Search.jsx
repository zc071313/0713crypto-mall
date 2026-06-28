import React, { useEffect, useState } from 'react'
import { Search as SearchIcon, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const HOT_KEYWORDS = ['iPhone', 'MacBook', 'Nike', 'SK-II', '戴森', '大闸蟹', 'Louis Vuitton']

export default function Search() {
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleSearch = async (kw = keyword) => {
    if (!kw.trim()) return
    setLoading(true)
    setSearched(true)
    try {
      const res = await axios.get(`/products?keyword=${encodeURIComponent(kw)}&limit=40`)
      if (res.success) setResults(res.data.products || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  return (
    <div className="page-enter">
      {/* Search bar */}
      <div className="sticky top-0 bg-dark-900/95 backdrop-blur-lg z-10 p-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input value={keyword} onChange={e => setKeyword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder="搜索商品..."
              className="w-full bg-dark-700 border border-dark-600 rounded-xl pl-10 pr-4 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
          </div>
          <button onClick={() => handleSearch()} className="btn-primary px-4 py-2.5 text-sm">搜索</button>
        </div>
      </div>

      {/* Hot keywords */}
      {!searched && (
        <div className="p-4">
          <p className="text-xs text-gray-500 mb-3">热门搜索</p>
          <div className="flex flex-wrap gap-2">
            {HOT_KEYWORDS.map(kw => (
              <button key={kw} onClick={() => { setKeyword(kw); handleSearch(kw) }}
                className="px-3 py-1.5 bg-dark-700 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-dark-600 transition-colors">
                {kw}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {loading && <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>}

      {searched && !loading && (
        results.length === 0
          ? <div className="text-center py-16 text-gray-500 text-sm">未找到相关商品</div>
          : <div className="grid grid-cols-2 gap-3 p-4">
              {results.map(p => {
                const images = typeof p.images === 'string' ? JSON.parse(p.images || '[]') : (p.images || [])
                return (
                  <div key={p.id} className="glass-card overflow-hidden cursor-pointer" onClick={() => navigate(`/user/product/${p.id}`)}>
                    <div className="h-36 bg-dark-700 overflow-hidden">
                      {images[0] ? <img src={images[0]} className="w-full h-full object-cover" alt={p.name} /> :
                       <div className="w-full h-full flex items-center justify-center text-gray-600">无图</div>}
                    </div>
                    <div className="p-2.5">
                      <p className="text-white text-xs line-clamp-2">{p.name}</p>
                      <p className="text-primary font-bold text-sm mt-1">${p.price}</p>
                    </div>
                  </div>
                )
              })}
            </div>
      )}
    </div>
  )
}
