import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRightLeft,
  FileText,
  Search,
  Server,
  Users,
  X,
} from 'lucide-react'
import { APP_ROUTE_METAS } from '../../config/routeMetadata'
import { getTransactions } from '../../services/simulationService'
import { getGateways } from '../../services/gatewayService'
import { getMerchants } from '../../services/merchantService'

interface SearchResultItem {
  id: string
  category: 'Transaction' | 'Gateway' | 'Merchant' | 'Page'
  title: string
  subtitle: string
  path: string
}

export default function GlobalSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []

    const items: SearchResultItem[] = []

    for (const r of APP_ROUTE_METAS) {
      if (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      ) {
        items.push({
          id: `page-${r.path}`,
          category: 'Page',
          title: r.title,
          subtitle: r.path,
          path: r.path,
        })
      }
    }

    for (const gw of getGateways()) {
      if (
        gw.name.toLowerCase().includes(q) ||
        gw.provider.toLowerCase().includes(q) ||
        gw.merchantCode.toLowerCase().includes(q)
      ) {
        items.push({
          id: `gw-${gw.id}`,
          category: 'Gateway',
          title: gw.name,
          subtitle: `${gw.provider} · ${gw.status}`,
          path: `/gateways/${gw.id}`,
        })
      }
    }

    for (const m of getMerchants()) {
      if (
        m.merchantName.toLowerCase().includes(q) ||
        m.merchantId.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      ) {
        items.push({
          id: `mer-${m.merchantId}`,
          category: 'Merchant',
          title: m.merchantName,
          subtitle: `${m.merchantId} · ${m.businessCategory}`,
          path: '/merchants',
        })
      }
    }

    for (const txn of getTransactions()) {
      if (
        txn.id.toLowerCase().includes(q) ||
        txn.referenceId.toLowerCase().includes(q) ||
        txn.merchantName.toLowerCase().includes(q)
      ) {
        items.push({
          id: `txn-${txn.id}`,
          category: 'Transaction',
          title: txn.id,
          subtitle: `${txn.merchantName} · ${txn.status}`,
          path: '/transactions',
        })
      }
    }

    return items.slice(0, 10)
  }, [query])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelect = (item: SearchResultItem) => {
    navigate(item.path)
    setQuery('')
    setIsOpen(false)
    setIsMobileOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      setIsMobileOpen(false)
      return
    }
    if (!results.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % results.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length)
    } else if (e.key === 'Enter' && isOpen) {
      e.preventDefault()
      const selected = results[activeIndex] ?? results[0]
      if (selected) handleSelect(selected)
    }
  }

  const getCategoryIcon = (category: SearchResultItem['category']) => {
    switch (category) {
      case 'Gateway':
        return <Server className="h-3.5 w-3.5 text-primary-600" />
      case 'Merchant':
        return <Users className="h-3.5 w-3.5 text-success-600" />
      case 'Transaction':
        return <ArrowRightLeft className="h-3.5 w-3.5 text-warning-600" />
      default:
        return <FileText className="h-3.5 w-3.5 text-navy-500" />
    }
  }

  return (
    <div ref={containerRef} className="relative">
      {/* Desktop search input */}
      <div className="relative hidden md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIndex(0)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search transactions, gateways, merchants..."
          aria-label="Global search"
          className="h-9 w-64 rounded-lg border border-surface-300 bg-surface-100 pl-9 pr-8 text-sm text-navy-700 placeholder-navy-300 outline-none transition-colors focus:border-primary-400 focus:bg-surface-50 focus:ring-2 focus:ring-primary-100 lg:w-80"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setIsOpen(false)
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Mobile search trigger */}
      <button
        type="button"
        onClick={() => setIsMobileOpen((v) => !v)}
        className="rounded-lg p-2 text-navy-400 transition-colors hover:bg-surface-200 hover:text-navy-700 md:hidden"
        aria-label="Open search"
      >
        <Search className="h-5 w-5" />
      </button>

      {/* Mobile search bar modal */}
      {isMobileOpen && (
        <div className="fixed inset-x-0 top-16 z-50 border-b border-surface-300 bg-surface-50 p-3 shadow-dropdown md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActiveIndex(0)
                setIsOpen(true)
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search transactions, gateways, merchants..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-surface-100 pl-9 pr-9 text-sm text-navy-800 outline-none focus:border-primary-500"
            />
            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-navy-400"
              aria-label="Close mobile search"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {query.trim() && (
            <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-surface-200 bg-surface-50">
              {results.length === 0 ? (
                <p className="p-3 text-center text-xs text-navy-500">
                  No results found for "{query}".
                </p>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="flex w-full items-center gap-2.5 border-b border-surface-200 px-3 py-2 text-left text-xs last:border-b-0 hover:bg-surface-100"
                  >
                    {getCategoryIcon(item.category)}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-navy-900">{item.title}</p>
                      <p className="truncate text-[11px] text-navy-500">{item.subtitle}</p>
                    </div>
                    <span className="text-[10px] font-medium text-navy-400">
                      {item.category}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Desktop results dropdown */}
      {isOpen && query.trim() && (
        <div className="absolute right-0 top-11 z-50 hidden w-96 rounded-xl border border-surface-300 bg-surface-50 py-1.5 shadow-modal md:block">
          {results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-navy-500">
              No matching transactions, gateways, merchants, or pages for{' '}
              <span className="font-semibold text-navy-800">"{query}"</span>.
            </div>
          ) : (
            <ul role="listbox" className="max-h-80 overflow-y-auto">
              {results.map((item, idx) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-center gap-3 px-3.5 py-2 text-left text-xs transition-colors ${
                      idx === activeIndex ? 'bg-primary-50' : 'hover:bg-surface-100'
                    }`}
                  >
                    {getCategoryIcon(item.category)}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-navy-900">{item.title}</p>
                      <p className="truncate text-[11px] text-navy-500">{item.subtitle}</p>
                    </div>
                    <span className="rounded bg-surface-200 px-1.5 py-0.5 text-[10px] font-medium text-navy-600">
                      {item.category}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
