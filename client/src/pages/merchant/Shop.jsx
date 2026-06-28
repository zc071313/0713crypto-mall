import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function MerchantShop() {
  const [form, setForm] = useState({ shop_name: '', description: '', shop_logo: '', shop_banner: '', notice: '' })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    axios.get('/shops/merchant/my').then(res => {
      if (res.success && res.data) {
        const s = res.data
        setForm({
          shop_name: s.shop_name || '',
          description: s.description || '',
          shop_logo: s.shop_logo || '',
          shop_banner: s.shop_banner || '',
          notice: s.notice || '',
        })
      }
    }).catch(e => console.error(e))
  }, [])

  const upload = async (field, e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(field)
    const fd = new FormData()
    fd.append('image', file)
    try {
      const res = await axios.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      if (res.success) setForm(f => ({ ...f, [field]: res.data.url }))
    } catch (e) { console.error(e) }
    finally { setUploading('') }
  }

  const save = async () => {
    if (!form.shop_name.trim()) return
    setSaving(true)
    try {
      const res = await axios.put('/shops/merchant/my', form)
      if (res.success) { setMsg('保存成功'); setTimeout(() => setMsg(''), 3000) }
    } catch (e) { console.error(e); setMsg('保存失败') }
    finally { setSaving(false) }
  }

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-6">店铺设置</h1>

      {msg && <div className="mb-4 p-3 bg-crypto/10 border border-crypto/20 rounded-xl text-crypto text-sm text-center">{msg}</div>}

      <div className="space-y-5">
        <div className="glass-card p-4">
          <h3 className="text-white font-medium text-sm mb-4">基本信息</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">店铺名称</label>
              <input value={form.shop_name} onChange={e => setForm(f => ({ ...f, shop_name: e.target.value }))} placeholder="请输入店铺名称"
                className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">店铺简介</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="简单介绍一下您的店铺"
                rows={3} className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary resize-none transition-all" />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1.5 block">店铺公告</label>
              <textarea value={form.notice} onChange={e => setForm(f => ({ ...f, notice: e.target.value }))} placeholder="买家下单前会看到这条公告"
                rows={2} className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary resize-none transition-all" />
            </div>
          </div>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-white font-medium text-sm mb-4">店铺Logo</h3>
          <label className="w-full h-32 rounded-xl border-2 border-dashed border-dark-600 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden">
            {uploading === 'shop_logo' ? <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /> :
             form.shop_logo ? <img src={form.shop_logo} className="w-full h-full object-cover" alt="logo" /> :
             <div className="text-center"><div className="text-gray-600 text-2xl mb-1">🏪</div><p className="text-gray-600 text-xs">点击上传</p></div>}
            <input type="file" accept="image/*" onChange={e => upload('shop_logo', e)} className="hidden" />
          </label>
        </div>

        <div className="glass-card p-4">
          <h3 className="text-white font-medium text-sm mb-4">店铺Banner</h3>
          <label className="w-full h-40 rounded-xl border-2 border-dashed border-dark-600 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden">
            {uploading === 'shop_banner' ? <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /> :
             form.shop_banner ? <img src={form.shop_banner} className="w-full h-full object-cover" alt="banner" /> :
             <div className="text-center"><div className="text-gray-600 text-2xl mb-1">🖼️</div><p className="text-gray-600 text-xs">点击上传</p></div>}
            <input type="file" accept="image/*" onChange={e => upload('shop_banner', e)} className="hidden" />
          </label>
        </div>

        <button onClick={save} disabled={saving} className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2">
          {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null}
          {saving ? '保存中...' : '保存修改'}
        </button>
      </div>
    </div>
  )
}
