import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Image, Plus, X, Upload } from 'lucide-react'
import { axios } from '../../store'

export default function MerchantProductEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const [form, setForm] = useState({ name: '', description: '', category_id: '', price: '', original_price: '', stock: '', images: [], specs: [] })
  const [categories, setCategories] = useState([])
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    axios.get('/categories').then(res => { if (res.success) setCategories(res.data || []) })
    if (isEdit) {
      axios.get(`/products/${id}`).then(res => {
        if (res.success) {
          const p = res.data
          setForm({ name: p.name, description: p.description || '', category_id: p.category_id || '', price: p.price, original_price: p.original_price || '', stock: p.stock, images: typeof p.images === 'string' ? JSON.parse(p.images) : (p.images || []), specs: [] })
        }
      })
    }
  }, [id])

  const uploadImage = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await axios.post('/upload/image', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      if (res.success) setForm(f => ({ ...f, images: [...f.images, res.data.url] }))
    } catch (err) { alert('上传失败') }
    finally { setUploading(false) }
  }

  const removeImage = (idx) => setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))

  const handleSubmit = async () => {
    if (!form.name || !form.price || !form.stock) return alert('请填写必填项')
    setSaving(true)
    try {
      if (isEdit) await axios.put(`/products/${id}`, form)
      else await axios.post('/products', form)
      navigate('/merchant/products')
    } catch (err) { alert(err?.message || '保存失败') }
    finally { setSaving(false) }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-dark-900 mb-6">{isEdit ? '编辑商品' : '发布新商品'}</h1>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">商品图片</label>
          <div className="grid grid-cols-4 gap-3">
            {form.images.map((img, idx) => (
              <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200">
                <img src={img} alt="" className="w-full h-full object-cover" />
                <button onClick={() => removeImage(idx)} className="absolute top-1 right-1 w-6 h-6 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70">
                  <X size={14} />
                </button>
              </div>
            ))}
            {form.images.length < 9 && (
              <label className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition-colors">
                {uploading ? <div className="w-6 h-6 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" /> : <Plus size={24} className="text-gray-400" />}
                <span className="text-xs text-gray-500 mt-1">上传图片</span>
                <input type="file" accept="image/*" onChange={uploadImage} className="hidden" />
              </label>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-2">最多上传9张图片，建议尺寸800x800px</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">商品名称 <span className="text-red-500">*</span></label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="请输入商品名称" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">商品分类 <span className="text-red-500">*</span></label>
            <select value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition">
              <option value="">请选择分类</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">商品描述</label>
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="请输入商品描述、卖点、规格等信息" rows={4} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition resize-none" />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">销售价格 <span className="text-red-500">*</span></label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">¥</span>
              <input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="0.00" className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">原价</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">¥</span>
              <input type="number" value={form.original_price} onChange={e => setForm(f => ({ ...f, original_price: e.target.value }))} placeholder="0.00" className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">库存数量 <span className="text-red-500">*</span></label>
            <input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} placeholder="请输入库存" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition" />
          </div>
        </div>
      </div>

      <button onClick={handleSubmit} disabled={saving} className="btn-crypto w-full mt-6 flex items-center justify-center gap-2">
        {saving ? <div className="w-5 h-5 border-2 border-dark-900/30 border-t-dark-900 rounded-full animate-spin" /> : <Upload size={18} />}
        {isEdit ? '更新商品' : '提交审核'}
      </button>
      <p className="text-center text-gray-600 text-xs mt-3">商品提交后需平台审核，审核通过后方可上架</p>
    </div>
  )
}