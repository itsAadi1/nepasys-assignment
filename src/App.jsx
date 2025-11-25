import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

const API_BASE = 'https://dummyjson.com'
const PAGE_SIZE = 12

const SORT_OPTIONS = [
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating-desc', label: 'Rating: High to Low' },
  { value: 'rating-asc', label: 'Rating: Low to High' },
]

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value)

const titleCase = (value) =>
  value
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())

const useTheme = () => {
  const getInitial = () => {
    if (typeof window === 'undefined') return 'light'
    return (
      window.localStorage.getItem('theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light')
    )
  }

  const [theme, setTheme] = useState(getInitial)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    window.localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  return { theme, toggleTheme }
}

const SkeletonCard = () => <div className="skeleton" aria-hidden="true" />

const CartPanel = ({ items }) => {
  const cartCount = items.reduce((acc, item) => acc + item.quantity, 0)
  const cartTotal = items.reduce(
    (acc, item) => acc + item.quantity * item.product.price,
    0,
  )

  return (
    <aside className="cart-panel glass-panel" aria-live="polite">
      <h2>Cart ({cartCount})</h2>
      {items.length === 0 ? (
        <p className="cart-empty">Your cart is empty. Start exploring!</p>
      ) : (
        <>
          <div className="cart-items">
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="cart-item">
                <span>
                  {product.title}{' '}
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    × {quantity}
                  </span>
                </span>
                <strong>{formatCurrency(product.price * quantity)}</strong>
              </div>
            ))}
          </div>
          <p style={{ marginTop: '0.9rem' }}>
            <strong>Total:</strong> {formatCurrency(cartTotal)}
          </p>
        </>
      )}
    </aside>
  )
}

function App() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([
    { slug: 'all', name: 'All categories' },
  ])
  const [category, setCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cart, setCart] = useState({})
  const { theme, toggleTheme } = useTheme()
  const sentinelRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    const fetchCategories = async () => {
      try {
        const response = await fetch(`${API_BASE}/products/categories`, {
          signal: controller.signal,
        })
        const data = await response.json()
        const normalized = (Array.isArray(data) ? data : [])
          .map((item) =>
            typeof item === 'string'
              ? { slug: item, name: titleCase(item) }
              : {
                  slug: item.slug,
                  name: item.name || titleCase(item.slug),
                },
          )
          .filter((item) => Boolean(item.slug))
        setCategories([{ slug: 'all', name: 'All categories' }, ...normalized])
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error(err)
        }
      }
    }
    fetchCategories()
    return () => controller.abort()
  }, [])

  const buildUrl = useCallback(
    (nextPage) => {
      const skip = nextPage * PAGE_SIZE
      const base =
        category === 'all'
          ? `${API_BASE}/products?limit=${PAGE_SIZE}&skip=${skip}`
          : `${API_BASE}/products/category/${encodeURIComponent(
              category,
            )}?limit=${PAGE_SIZE}&skip=${skip}`
      return base
    },
    [category],
  )

  useEffect(() => {
    setProducts([])
    setPage(0)
    setHasMore(true)
  }, [category])

  useEffect(() => {
    let ignore = false
    const controller = new AbortController()

    const loadProducts = async () => {
      if (!hasMore && page !== 0) return
      setLoading(true)
      setError('')
      try {
        const response = await fetch(buildUrl(page), {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Failed to fetch products')
        const data = await response.json()
        if (ignore) return
        setProducts((prev) =>
          page === 0 ? data.products : [...prev, ...data.products],
        )
        setHasMore(data.total > (page + 1) * PAGE_SIZE)
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error(err)
          setError(err.message || 'Something went wrong')
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadProducts()

    return () => {
      ignore = true
      controller.abort()
    }
  }, [buildUrl, page, hasMore])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setPage((prev) => prev + 1)
        }
      },
      { rootMargin: '200px' },
    )
    const el = sentinelRef.current
    if (el) observer.observe(el)

    return () => observer.disconnect()
  }, [hasMore, loading])

  const handleAddToCart = (product) =>
    setCart((prev) => {
      const next = { ...prev }
      const existing = next[product.id]
      next[product.id] = existing
        ? { ...existing, quantity: existing.quantity + 1 }
        : { product, quantity: 1 }
      return next
    })

  const filteredProducts = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase()
    const filtered = normalized
      ? products.filter((p) => p.title.toLowerCase().includes(normalized))
      : products

    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'price-desc':
          return b.price - a.price
        case 'price-asc':
          return a.price - b.price
        case 'rating-asc':
          return a.rating - b.rating
        case 'rating-desc':
        default:
          return b.rating - a.rating
      }
    })
    return sorted
  }, [products, searchTerm, sortBy])

  const cartItems = Object.values(cart)

  return (
    <div className="app">
      <section className="glass-panel">
        <header className="header">
          <div className="title-group">
            <h1>NEPASYS Products</h1>
            <p>Search, filter, and shop with ease</p>
          </div>
          <div className="theme-toggle">
            <span>{theme === 'light' ? 'Light mode' : 'Dark mode'}</span>
            <button onClick={toggleTheme}>
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </header>
        <div className="controls">
          <div className="control">
            <label htmlFor="search">Search products</label>
            <input
              id="search"
              type="search"
              placeholder="Try “phone”, “shoes”, etc."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <div className="control">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="control">
            <label htmlFor="sort">Sort by</label>
            <select
              id="sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="glass-panel">
        {error && <div className="status">{error}</div>}
        {!error && filteredProducts.length === 0 && !loading && (
          <p className="status">No products match your search criteria.</p>
        )}
        <div className="grid">
          {filteredProducts.map((product) => (
            <article key={product.id} className="product-card">
              <img src={product.thumbnail} alt={product.title} />
              <h3>{product.title}</h3>
              <p>{product.description}</p>
              <div className="product-meta">
                <span>{formatCurrency(product.price)}</span>
                <span className="rating">
                  ⭐ {Number(product.rating).toFixed(1)}
                </span>
              </div>
              <button className="add-btn" onClick={() => handleAddToCart(product)}>
                Add to cart
              </button>
            </article>
          ))}
          {loading &&
            filteredProducts.length === 0 &&
            Array.from({ length: 6 }).map((_, idx) => <SkeletonCard key={idx} />)}
        </div>
        {loading && filteredProducts.length > 0 && (
          <p className="status">Loading more products…</p>
        )}
        <div ref={sentinelRef} style={{ height: 1 }} />
      </section>

      <CartPanel items={cartItems} />
    </div>
  )
}

export default App
