import React, { useEffect, useState } from 'react'
import { Plus, Trash2, Check } from 'lucide-react'
import { axios } from '../../store'

export default function Addresses() {
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', province: '', city: '', district: '', detail: '', is_default: false })

  useEffect(() => { fetchAddresses() }, [])

  const fetchAddresses = async () => {
    try {
      const res = await axios.get('/users/addresses')
      if (res.success) setAddresses(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const addAddress = async () => {
    if (!form.name || !form.phone || !form.detail) return
    try {
      const res = await axios.post('/users/addresses', form)
      if (res.success) {
        setAddresses(prev => res.data ? [...prev, res.data] : prev)
        setShowForm(false)
        setForm({ name: '', phone: '', province: '', city: '', district: '', detail: '', is_default: false })
      }
    } catch (e) { console.error(e) }
  }

  const removeAddress = async (id) => {
    if (!confirm('确定删除该地址？')) return
    try {
      await axios.delete(`/users/addresses/${id}`)
      setAddresses(prev => prev.filter(a => a.id !== id))
    } catch (e) { console.error(e) }
  }

  const setDefault = async (id) => {
    try {
      await axios.put(`/users/addresses/${id}/default`)
      setAddresses(prev => prev.map(a => ({ ...a, is_default: a.id === id })))
    } catch (e) { console.error(e) }
  }

  const field = (label, key, placeholder = '') => (
    <div>
      <label className="text-xs text-gray-400 mb-1 block">{label}</label>
      <input value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} placeholder={placeholder}
        className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
    </div>
  )

  return (
    <div className="p-4 page-enter">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-white font-bold text-lg">收货地址</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm flex items-center gap-1">
          <Plus size={16} /> 新增
        </button>
      </div>

      {loading ? <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 rounded-xl shimmer" />)}</div> :
       addresses.length === 0 ? <div className="text-center py-16 text-gray-500 text-sm">暂无地址</div> :
       <div className="space-y-3 mb-20">
         {addresses.map(addr => (
           <div key={addr.id} className={`glass-card p-4 ${addr.is_default ? 'border border-primary/50' : ''}`}>
             <div className="flex items-start justify-between">
               <div className="flex-1">
                 <div className="flex items-center gap-2 mb-1">
                   <span className="text-white font-medium text-sm">{addr.name}</span>
                   <span className="text-gray-500 text-xs">{addr.phone}</span>
                   {addr.is_default && <span className="badge badge-primary text-xs">默认</span>}
                 </div>
                 <p className="text-gray-500 text-xs">{[addr.province, addr.city, addr.district, addr.detail].filter(Boolean).join(' ')}</p>
               </div>
               <div className="flex items-center gap-2">
                 {!addr.is_default && (
                   <button onClick={() => setDefault(addr.id)} className="w-7 h-7 bg-dark-700 rounded-full flex items-center justify-center text-gray-500 hover:text-crypto">
                     <Check size={14} />
                   </button>
                 )}
                 <button onClick={() => removeAddress(addr.id)} className="w-7 h-7 bg-dark-700 rounded-full flex items-center justify-center text-gray-500 hover:text-danger">
                   <Trash2 size={14} />
                 </button>
               </div>
             </div>
           </div>
         ))}
       </div>}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-end z-50">
          <div className="bg-dark-800 w-full rounded-t-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold">新增地址</h3>
              <button onClick={() => setShowForm(false)} className="text-gray-500">取消</button>
            </div>
            <div className="space-y-3">
              {field('收货人', 'name', '请输入收货人')}
              {field('手机号', 'phone', '请输入手机号')}
              <div className="grid grid-cols-3 gap-2">
                {field('省', 'province', '省')}
                {field('市', 'city', '市')}
                {field('区', 'district', '区')}
              </div>
              {field('详细地址', 'detail', '街道、门牌号等')}
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.is_default} onChange={e => setForm({ ...form, is_default: e.target.checked })}
                  className="w-4 h-4 accent-primary" />
                <span className="text-xs text-gray-400">设为默认地址</span>
              </label>
              <button onClick={addAddress} className="btn-primary w-full py-3 text-sm mt-2">保存地址</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
