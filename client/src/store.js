import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'

const API = '/api'

// Axios defaults
axios.defaults.baseURL = API

// Request interceptor
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor
axios.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    // 403 也是服务器返回的业务错误，直接透传让调用方处理
    return Promise.reject(err.response?.data || err)
  }
)

export const useStore = create(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      token: null,
      isAuthenticated: false,

      // Cart
      cartCount: 0,

      // Platform config
      config: {},

      // Actions
      setAuth: (user, token) => {
        set({ user, token, isAuthenticated: !!token })
        if (token) axios.defaults.headers.common.Authorization = `Bearer ${token}`
      },

      logout: () => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        delete axios.defaults.headers.common.Authorization
        set({ user: null, token: null, isAuthenticated: false, cartCount: 0 })
      },

      fetchCartCount: async () => {
        try {
          const res = await axios.get('/users/cart')
          set({ cartCount: res.data?.length || 0 })
        } catch {}
      },

      fetchConfig: async () => {
        try {
          const res = await axios.get('/admin/config')
          set({ config: res.data || {} })
        } catch {}
      },

      updateUser: (updates) => {
        set({ user: { ...get().user, ...updates } })
      },

      syncUser: async () => {
        try {
          const res = await axios.get('/auth/me')
          if (res.success && res.data) {
            const currentUser = get().user || {}
            set({ user: { ...currentUser, ...res.data }, isAuthenticated: true })
            return res.data
          }
        } catch (err) {
          // token invalid, clear auth
          get().logout()
        }
        return null
      }
    }),
    {
      name: 'cryptomall-storage',
      partialize: (state) => ({ token: state.token, user: state.user })
    }
  )
)

export { axios }
export default useStore
