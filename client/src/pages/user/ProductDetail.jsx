import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { axios } from '../../store'

export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [qty, setQty] = useState(1)
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [addedMsg, setAddedMsg] = useState('')

  useEffect(() => {
    axios.get(`/products/${id}`).then(res => { if (res.success) setProduct(res.data) }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [id])

  const addToCart = async () => {
    if (adding) return
    setAdding(true)
    try {
      const res = await axios.post('/users/cart', { product_id: id, quantity: qty })
      if (res.success) {
        setAddedMsg(`已加入购物车 x${qty}`)
        setTimeout(() => setAddedMsg(''), 2000)
      }
    } catch (e) { console.error(e) }
    finally { setAdding(false) }
  }

  if (loading) return <div className="p-6 flex justify-center"><div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
  if (!product) return <div className="p-6 text-center text-gray-500 text-sm">商品不存在</div>

  const images = typeof product.images === 'string' ? JSON.parse(product.images || '[]') : (product.images || [])

  return (
    <div className="pb-24 page-enter">
      {/* Image */}
      <div className="relative">
        {images[0] ? <img src={images[0]} className="w-full h-80 object-cover" alt={product.name} /> :
         <div className="w-full h-80 bg-dark-700 flex items-center justify-center text-gray-600">无图</div>}
        <button onClick={() => navigate(-1)} className="absolute top-4 left-4 w-9 h-9 bg-black/50 rounded-full flex items-center justify-center text-white backdrop-blur-sm">
          ←
        </button>
      </div>

      {/* Info */}
      <div className="p-4 space-y-4">
        <div>
          <h1 className="text-white font-bold text-lg mb-1">{product.name}</h1>
          <div className="flex items-center gap-3">
            <span className="text-primary font-bold text-2xl price-gradient">${product.price}</span>
            {product.stock > 0 ? <span className="badge badge-crypto">有货</span> : <span className="badge badge-danger">缺货</span>}
          </div>
        </div>

        {product.shop_name && (
          <div className="glass-card p-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold text-sm">
              {product.shop_name[0]?.toUpperCase()}
            </div>
            <div>
              <p className="text-white text-sm font-medium">{product.shop_name}</p>
              <p className="text-gray-500 text-xs">官方店铺</p>
            </div>
          </div>
        )}

        {product.description && (
          <div>
            <h3 className="text-white font-medium text-sm mb-2">商品详情</h3>
            <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-wrap">{product.description}</p>
          </div>
        )}

        {/* Reviews */}
        <div>
          <h3 className="text-white font-medium text-sm mb-2">评价</h3>
          {product.reviews?.length > 0 ? (
            <div className="space-y-2">
              {product.reviews.map(r => (
                <div key={r.id} className="glass-card p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-gray-400 text-xs">{r.user_nickname || '匿名用户'}</span>
                    <span className="text-amber-400 text-xs">{'★'.repeat(r.rating || 5)}</span>
                  </div>
                  <p className="text-gray-300 text-xs">{r.content}</p>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-500 text-sm">暂无评价</p>}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="fixed bottom-16 left-0 right-0 glass-card border-t border-dark-700 p-4 flex items-center gap-3">
        <button onClick={() => navigate('/user/cart')} className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center text-gray-400 hover:bg-dark-600">
          🛒
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => setQty(q => Math.max(1, q - 1))} className="w-9 h-9 bg-dark-700 rounded-xl flex items-center justify-center text-gray-400 text-lg">−</button>
          <span className="text-white text-sm w-8 text-center">{qty}</span>
          <button onClick={() => setQty(q => q + 1)} className="w-9 h-9 bg-dark-700 rounded-xl flex items-center justify-center text-gray-400 text-lg">+</button>
        </div>
        <button onClick={addToCart} disabled={adding || product.stock === 0}
          className={`flex-1 py-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${addedMsg ? 'bg-crypto/20 text-crypto' : adding ? 'bg-dark-600 text-gray-600' : 'btn-primary'}`}>
          {addedMsg || (adding ? '添加中...' : '加入购物车')}
        </button>
      </div>
    </div>
  )
}
