import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Image } from 'lucide-react';
import { axios } from '../../store';

export default function AdminBanners() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', image: '', link: '', sort: 0 });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    axios.get('/admin/banners').then(res => {
      if (res.success) setBanners(res.data || []);
    }).catch(e => console.error(e)).finally(() => setLoading(false));
  }, []);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await axios.post('/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (res.success) setForm({ ...form, image: res.data.url });
    } catch (e) { console.error(e); }
    finally { setUploading(false); }
  };

  const addBanner = async () => {
    if (!form.title || !form.image) return;
    try {
      const res = await axios.post('/admin/banners', form);
      if (res.success) {
        setBanners(prev => [{ ...form, id: res.data.id }, ...prev]);
        setShowAdd(false);
        setForm({ title: '', image: '', link: '', sort: 0 });
      }
    } catch (e) { console.error(e); }
  };

  const removeBanner = async (id) => {
    if (!confirm('确认删除该Banner？')) return;
    try {
      await axios.delete('/admin/banners/' + id);
      setBanners(prev => prev.filter(b => b.id !== id));
    } catch (e) { console.error(e); }
  };

  return (
    <div className="p-6 page-enter">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-white font-bold text-xl">Banner 管理</h1>
        <button onClick={() => setShowAdd(true)} className="btn-primary text-sm flex items-center gap-1.5">
          <Plus size={16} /> 添加 Banner
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {loading ? [1,2,3,4].map(i => <div key={i} className="h-40 rounded-xl shimmer" />) :
         banners.length === 0 ? <div className="col-span-2 text-center py-16 text-gray-500 text-sm">暂无 Banner</div> :
         banners.map(b => (
          <div key={b.id} className="glass-card overflow-hidden">
            <div className="h-32 bg-dark-700 overflow-hidden relative">
              {b.image ? <img src={b.image} className="w-full h-full object-cover" alt={b.title} /> :
               <div className="w-full h-full flex items-center justify-center"><Image size={32} className="text-dark-600" /></div>}
              <button onClick={() => removeBanner(b.id)} className="absolute top-2 right-2 w-7 h-7 bg-danger/80 rounded-full flex items-center justify-center hover:bg-danger transition-colors">
                <Trash2 size={14} className="text-white" />
              </button>
            </div>
            <div className="p-3">
              <p className="text-white text-sm font-medium">{b.title}</p>
              <p className="text-gray-500 text-xs mt-0.5">排序 {b.sort}</p>
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass-card p-6 w-full max-w-sm">
            <h3 className="text-white font-bold mb-4">添加 Banner</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">标题</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Banner 标题"
                  className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">图片</label>
                <label className="w-full flex items-center justify-center gap-2 bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 cursor-pointer hover:border-primary/50 transition-colors">
                  {uploading ? <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /> :
                   <><Image size={16} className="text-gray-500" />
                   <span className="text-sm text-gray-500">{form.image ? '已上传 ✓' : '点击上传图片'}</span></>}
                  <input type="file" accept="image/*" onChange={upload} className="hidden" />
                </label>
                {form.image && <img src={form.image} className="mt-2 w-full h-24 object-cover rounded-lg" alt="preview" />}
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">跳转链接（可选）</label>
                <input value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://..."
                  className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">排序</label>
                <input type="number" value={form.sort} onChange={e => setForm({ ...form, sort: parseInt(e.target.value) || 0 })} placeholder="0"
                  className="w-full bg-dark-700 border border-dark-600 rounded-xl px-3 py-2.5 text-white text-sm outline-none focus:border-primary transition-all" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2 border border-dark-600 text-gray-400 rounded-xl text-sm hover:bg-dark-700 transition-colors">取消</button>
              <button onClick={addBanner} className="flex-1 btn-primary text-sm">确认添加</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
