import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  getCatalog,
  saveCatalogDrop,
  saveCatalogProduct,
  type CatalogDrop,
  type CatalogProduct,
  type CatalogResponse,
  type Product,
} from '../../lib/api'
import {
  allProducts,
  cleanDrop,
  cleanProduct,
  normalizeCatalog,
  normalizeProduct,
  placeProduct,
} from '../../lib/admin-catalog'

type Drafts<T> = Record<string, T>

/** Keeps `next` only while it differs from what the server has. */
function withDraft<T>(drafts: Drafts<T>, id: string, next: T, saved: T): Drafts<T> {
  const rest = { ...drafts }
  if (JSON.stringify(next) === JSON.stringify(saved)) delete rest[id]
  else rest[id] = next
  return rest
}

function without<T>(drafts: Drafts<T>, id: string): Drafts<T> {
  const rest = { ...drafts }
  delete rest[id]
  return rest
}

function useCatalogState() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null)
  const [failed, setFailed] = useState(false)
  const [productDrafts, setProductDrafts] = useState<Drafts<CatalogProduct>>({})
  const [dropDrafts, setDropDrafts] = useState<Drafts<CatalogDrop>>({})
  const [shopDraft, setShopDraft] = useState<Product[] | null>(null)
  const [saving, setSaving] = useState<Drafts<true>>({})
  // Bumped by every load and save, so a slow, older load can't overwrite newer data.
  const version = useRef(0)

  const reload = useCallback(async () => {
    const mine = ++version.current
    try {
      const next = normalizeCatalog(await getCatalog())
      if (mine !== version.current) return
      setCatalog(next)
      setFailed(false)
    } catch (err) {
      console.error('Failed to load catalog', err)
      if (mine === version.current) setFailed(true)
    }
  }, [])

  const dirty =
    Object.keys(productDrafts).length > 0 || Object.keys(dropDrafts).length > 0 || shopDraft !== null

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const products = useMemo(() => (catalog ? allProducts(catalog) : []), [catalog])

  function updateProduct(id: string, patch: Partial<CatalogProduct>) {
    const saved = products.find((item) => item.id === id)
    if (!saved) return
    setProductDrafts((drafts) => withDraft(drafts, id, { ...(drafts[id] ?? saved), ...patch }, saved))
  }

  function updateDrop(id: string, patch: Partial<CatalogDrop>) {
    const saved = catalog?.drops.find((item) => item.id === id)
    if (!saved) return
    setDropDrafts((drafts) => withDraft(drafts, id, { ...(drafts[id] ?? saved), ...patch }, saved))
  }

  /** Rejects with the server's error code as the message. */
  async function saveProduct(id: string) {
    const draft = productDrafts[id]
    if (!draft) return
    setSaving((current) => ({ ...current, [id]: true }))
    try {
      const result = normalizeProduct(await saveCatalogProduct(cleanProduct(draft)))
      version.current += 1
      setCatalog((current) => (current ? placeProduct(current, result) : current))
      setProductDrafts((drafts) => without(drafts, id))
    } finally {
      setSaving((current) => without(current, id))
    }
  }

  async function saveDrop(id: string) {
    const draft = dropDrafts[id]
    if (!draft) return
    const clean = cleanDrop(draft)
    setSaving((current) => ({ ...current, [id]: true }))
    try {
      await saveCatalogDrop(clean)
      version.current += 1
      setCatalog((current) =>
        current
          ? {
              ...current,
              drops: current.drops.map((drop) => (drop.id === id ? { ...drop, ...clean } : drop)),
            }
          : current,
      )
      setDropDrafts((drafts) => without(drafts, id))
    } finally {
      setSaving((current) => without(current, id))
    }
  }

  return {
    catalog,
    products,
    failed,
    reload,
    productDrafts,
    dropDrafts,
    updateProduct,
    updateDrop,
    discardProduct: (id: string) => setProductDrafts((drafts) => without(drafts, id)),
    discardDrop: (id: string) => setDropDrafts((drafts) => without(drafts, id)),
    saveProduct,
    saveDrop,
    saving,
    shopDraft,
    setShopDraft,
  }
}

const CatalogContext = createContext<ReturnType<typeof useCatalogState> | null>(null)

/** Holds the catalog and unsaved edits, so they survive moving between admin pages. */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const value = useCatalogState()
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export function useCatalog() {
  const value = useContext(CatalogContext)
  if (!value) throw new Error('useCatalog needs CatalogProvider')
  return value
}
