import React from 'react'
import { Search, Bell } from 'lucide-react'

export default function PageHeader({ title, showBack = false, onBack, rightAction, children }) {
  return (
    <div className="sticky top-0 z-50 bg-dark-900/95 backdrop-blur-lg border-b border-dark-700">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2 flex-1">
          {showBack && (
            <button onClick={onBack} className="p-1.5 -ml-1.5 hover:bg-dark-700 rounded-lg transition-colors">
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          {title ? (
            <h1 className="text-lg font-bold text-white truncate">{title}</h1>
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-orbitron text-primary font-bold text-lg">Crypto</span>
              <span className="font-orbitron text-crypto font-bold text-lg">Mall</span>
            </div>
          )}
        </div>
        {rightAction || (
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-dark-700 rounded-xl transition-colors">
              <Search size={20} className="text-gray-400" />
            </button>
            <button className="p-2 hover:bg-dark-700 rounded-xl transition-colors relative">
              <Bell size={20} className="text-gray-400" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full" />
            </button>
          </div>
        )}
      </div>
      {children}
    </div>
  )
}
