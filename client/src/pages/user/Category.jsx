import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { axios } from '../../store'

const SORT_OPTIONS = [
  { id: 'latest', label: '最新' },
  { id: 'sales', label: '销量' },
  { id: 'price_asc', label: '价格升' },
  { id: 'price_desc', label: '价格降' },
]

const CATEGORY_MAP = {
  1: '手机数码', 2: '电脑办公', 3: '潮流服饰', 4: '运动户外',
  5: '美妆护肤', 6: '食品生鲜', 7: '图书音像', 8: '奢品钟表',
}

export default function Category() {
  const { id } = useParams()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('latest')
  const navigate = useNavigate()

  useEffect(() => {
    setLoading(true)
    const sortMap = { latest: 'id', sales: 'sales_count', price_asc: 'price', price_desc: 'price' }
    const orderMap = { latest: 'desc', sales: 'desc', price_asc: 'asc', price_desc: 'desc' }
    axios.get(`/products?category_id=${id}&sort_by=${sortMap[sort]}&order=${orderMap[sort]}&limit=40`)
      .then(res => { if (res.success) setProducts(res.data.products || []) })
      .catch(e => console.error(e))
      .finally(() => setLoading(false))
  }, [id, sort])

  return (
    <div className="page-enter">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-dark-900/95 backdrop-blur-lg px-4 pt-3 pb-2">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => navigate(-1)} className="text-gray-400 text-sm">← 返回</button>
          <h1 className="text-white font-bold">{CATEGORY_MAP[id] || '分类'}</h1>
          <button onClick={() => navigate('/user/search')} className="text-gray-400 text-sm">搜索</button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {SORT_OPTIONS.map(opt => (
            <button key={opt.id} onClick={() => setSort(opt.id)}
              className={`px-3 py-1 rounded-lg text-xs whitespace-nowrap transition-colors ${sort === opt.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400'}`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products */}
      <div className="p-4 pb-24">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-52 rounded-xl shimmer" />)}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16 text-gray-500 text-sm">该分类暂无商品</div>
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
                      <span className="text-gray-600 text-xs">销量 {p.sales_count || 0}</span>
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
