// Toast/Notification System
'use client'

import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Toast, ToastType } from '@/types'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

// --------------------------------------------
// Toast Component
// --------------------------------------------
interface ToastProps {
  toast: Toast
  onClose: (id: string) => void
}

function ToastComponent({ toast, onClose }: ToastProps) {
  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  }

  const colors = {
    success: 'border-green-500 bg-green-500/10 text-green-300',
    error: 'border-red-500 bg-red-500/10 text-red-300',
    warning: 'border-yellow-500 bg-yellow-500/10 text-yellow-300',
    info: 'border-blue-500 bg-blue-500/10 text-blue-300',
  }

  const Icon = icons[toast.type]

  return (
    <div
      className={cn(
        'fixed bottom-6 right-6 z-50 min-w-[300px] max-w-md',
        'animate-slide-up rounded-xl border p-4 shadow-lg backdrop-blur-sm',
        colors[toast.type]
      )}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          {toast.title && (
            <p className="font-medium text-nrw-text-primary">{toast.title}</p>
          )}
          {toast.message && (
            <p className="text-sm text-nrw-text-secondary mt-0.5">{toast.message}</p>
          )}
        </div>
        <button
          onClick={() => onClose(toast.id)}
          className="text-nrw-text-muted hover:text-nrw-text-primary transition-colors p-1"
          aria-label="Schließen"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

// --------------------------------------------
// Toast Context
// --------------------------------------------
interface ToastContextType {
  toasts: Toast[]
  showToast: (toast: Omit<Toast, 'id'>) => void
  hideToast: (id: string) => void
  success: (title: string, message?: string) => void
  error: (title: string, message?: string) => void
  warning: (title: string, message?: string) => void
  info: (title: string, message?: string) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const showToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2, 9)
    const newToast = { ...toast, id, duration: toast.duration ?? 5000 }
    setToasts(prev => [...prev, newToast])

    if (newToast.duration && newToast.duration > 0) {
      setTimeout(() => hideToast(id), newToast.duration)
    }
  }, [])

  const hideToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const success = useCallback((title: string, message?: string) => showToast({ type: 'success', title, message }), [showToast])
  const error = useCallback((title: string, message?: string) => showToast({ type: 'error', title, message }), [showToast])
  const warning = useCallback((title: string, message?: string) => showToast({ type: 'warning', title, message }), [showToast])
  const info = useCallback((title: string, message?: string) => showToast({ type: 'info', title, message }), [showToast])

  return (
    <ToastContext.Provider value={{ toasts, showToast, hideToast, success, error, warning, info }}>
      {children}
      {toasts.map(toast => (
        <ToastComponent key={toast.id} toast={toast} onClose={hideToast} />
      ))}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast muss innerhalb eines ToastProvider verwendet werden')
  }
  return context
}

// Helper Funktionen für einfache Nutzung
export function useToastHelpers() {
  const { showToast } = useToast()

  return {
    success: (title: string, message?: string) => showToast({ type: 'success', title, message }),
    error: (title: string, message?: string) => showToast({ type: 'error', title, message }),
    warning: (title: string, message?: string) => showToast({ type: 'warning', title, message }),
    info: (title: string, message?: string) => showToast({ type: 'info', title, message }),
  }
}