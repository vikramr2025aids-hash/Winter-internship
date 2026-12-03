import { useEffect, useState } from 'react'
import axios from 'axios'
import { formatCurrency } from '../lib/formatCurrency.js'

export default function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const response = await axios.get('https://fakestoreapi.com/products', {
          signal: controller.signal,
        })
        setProducts(response.data)
      } catch (requestError) {
        if (!axios.isCancel(requestError)) {
          setError('We couldn’t load products. Check your connection and try again.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [])

  return (
    <main className="public-page products-page">
      <header className="page-intro">
        <p className="page-eyebrow">THE CATALOG</p>
        <h1>Products</h1>
        <p>Browse the latest picks from our store.</p>
      </header>

      {loading && <p className="page-message" role="status">Loading products…</p>}
      {error && <p className="page-error" role="alert">{error}</p>}
      {!loading && !error && products.length === 0 && (
        <p className="page-message">No products are available right now.</p>
      )}
      {!loading && !error && products.length > 0 && (
        <section className="products-grid" aria-label="Products">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image-wrap">
                <img src={product.image} alt={product.title} loading="lazy" />
              </div>
              <div className="product-info">
                <span className="product-category">{product.category}</span>
                <h2>{product.title}</h2>
                <div className="product-card-bottom">
                  <strong>{formatCurrency(product.price)}</strong>
                  {product.rating && <span className="product-rating">★ {product.rating.rate} <small>({product.rating.count})</small></span>}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}
