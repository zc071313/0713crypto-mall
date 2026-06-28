import React from 'react'
import { Link } from 'react-router-dom'

export default function ProductCard({ product }) {
  const images = typeof product.images === 'string' ? JSON.parse(product.images || '[]') : (product.images || [])
  const mainImage = images[0] || 'https://picsum.photos/300/300?gray'

  return (
    <Link to={`/user/product/${product.id}`} className="block">
      <div className="glass-card overflow-hidden transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]">
        <div className="relative aspect-square bg-dark-700 overflow-hidden">
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          {product.is_featured === 1 && (
            <span className="absolute top-2 left-2 badge badge-crypto text-xs">热卖</span>
          )}
          {product.original_price && parseFloat(product.original_price) > parseFloat(product.price) && (
            <span className="absolute top-2 right-2 bg-danger/90 text-white text-xs px-1.5 py-0.5 rounded-lg">
              {Math.round((1 - parseFloat(product.price) / parseFloat(product.original_price)) * 100)}% OFF
            </span>
          )}
        </div>
        <div className="p-3">
          <h3 className="text-sm font-medium text-white line-clamp-2 leading-snug mb-2">
            {product.name}
          </h3>
          <div className="flex items-center gap-1 mb-1">
            {product.shop_name && (
              <span className="text-xs text-gray-500 truncate max-w-[80px]">{product.shop_name}</span>
            )}
            <span className="text-xs text-gray-600">|</span>
            <span className="text-xs text-gray-500">销量 {product.sales}</span>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-primary font-bold text-base">${product.price}</span>
              {product.original_price && (
                <span className="text-xs text-gray-500 line-through ml-1">${product.original_price}</span>
              )}
            </div>
            <span className="text-xs text-gray-500">库存{product.stock}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
