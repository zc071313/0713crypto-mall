import React, { useEffect, useState } from 'react'
import { axios } from '../../store'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => {
    const url = roleFilter ? `/admin/users?role=${roleFilter}` : '/admin/users'
    axios.get(url).then(res => {
      if (res.success) setUsers((res.data?.users || []).map(u => ({ ...u, banned: u.status === 'frozen' })))
    }).catch(e => console.error(e)).finally(() => setLoading(false))
  }, [roleFilter])

  const toggleBan = async (id, status) => {
    const newStatus = status === 'frozen' ? 'active' : 'frozen'
    await axios.put(`/admin/users/${id}/status`, { status: newStatus }).catch(e => console.error(e))
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: newStatus, banned: newStatus === 'frozen' } : u))
  }

  const tabs = [
    { id: '', label: '全部' },
    { id: 'user', label: '普通用户' },
    { id: 'merchant', label: '商家' },
    { id: 'admin', label: '管理员' },
  ]

  return (
    <div className="p-6 page-enter">
      <h1 className="text-white font-bold text-xl mb-4">用户管理</h1>

      <div className="flex gap-2 mb-4">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setRoleFilter(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm transition-colors ${roleFilter === tab.id ? 'bg-primary text-white' : 'bg-dark-700 text-gray-400 hover:bg-dark-600'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="glass-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 text-xs border-b border-dark-700">
              <th className="text-left p-4 font-medium">用户</th>
              <th className="text-left p-4 font-medium">角色</th>
              <th className="text-center p-4 font-medium">状态</th>
              <th className="text-right p-4 font-medium">注册时间</th>
              <th className="text-center p-4 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? [1,2,3,4,5].map(i => <tr key={i}><td colSpan={5} className="p-4"><div className="h-10 rounded shimmer" /></td></tr>) :
             users.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-gray-500">暂无数据</td></tr> :
             users.map(u => (
              <tr key={u.id} className="border-b border-dark-700/50 hover:bg-dark-700/30">
                <td className="p-4">
                  <p className="text-white text-sm">{u.nickname || u.email}</p>
                  <p className="text-gray-500 text-xs">{u.email}</p>
                </td>
                <td className="p-4">
                  <span className="badge badge-primary">{u.role === 'merchant' ? '商家' : u.role === 'admin' ? '管理员' : '用户'}</span>
                </td>
                <td className="p-4 text-center">
                  <span className={`badge ${u.status === 'frozen' ? 'badge-danger' : 'badge-crypto'}`}>{u.status === 'frozen' ? '已封禁' : '正常'}</span>
                </td>
                <td className="p-4 text-right text-gray-500 text-xs">{u.created_at?.split('T')[0]}</td>
                <td className="p-4 text-center">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggleBan(u.id, u.status)}
                      className={`px-3 py-1 text-xs rounded-lg transition-colors ${u.status === 'frozen' ? 'bg-crypto/20 text-crypto hover:bg-crypto/30' : 'bg-danger/20 text-danger hover:bg-danger/30'}`}>
                      {u.status === 'frozen' ? '解封' : '封禁'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
