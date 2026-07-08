import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../api";
import ProductModal from "../components/ProductModal";
import "./Dashboard.css";

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [toast, setToast] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [stats, setStats] = useState({ total: 0, categories: 0, totalValue: 0 });

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await API.get("/products");
      setProducts(res.data.products);
      const cats = [...new Set(res.data.products.map((p) => p.category))];
      const totalVal = res.data.products.reduce((sum, p) => sum + parseFloat(p.price) * p.stock, 0);
      setStats({ total: res.data.total, categories: cats.length, totalValue: totalVal });
    } catch (err) {
      console.error(err);
      showToast("Failed to fetch products", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSave = async (formData) => {
    try {
      if (editProduct) {
        await API.put(`/products/${editProduct.id}`, formData);
        showToast("Product updated successfully!");
      } else {
        await API.post("/products", formData);
        showToast("Product added successfully!");
      }
      setShowModal(false);
      setEditProduct(null);
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || "Operation failed", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/products/${id}`);
      showToast("Product deleted successfully!");
      setDeleteConfirm(null);
      fetchData();
    } catch (err) {
      showToast("Failed to delete product", "error");
    }
  };

  const openEdit = (product) => { setEditProduct(product); setShowModal(true); };
  const openAdd = () => { setEditProduct(null); setShowModal(true); };

  const categories = ["All", ...new Set(products.map((p) => p.category))];
  const filtered = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "All" || p.category === categoryFilter;
    return matchSearch && matchCat;
  });

  const formatPrice = (n) => `PKR ${parseFloat(n).toLocaleString("en-PK")}`;
  const stockBadge = (s) => {
    if (s === 0) return <span className="badge badge-out">Out of Stock</span>;
    if (s < 5) return <span className="badge badge-low">Low Stock</span>;
    return <span className="badge badge-ok">In Stock</span>;
  };

  return (
    <div className="dashboard">
      {/* Navbar */}
      <nav className="navbar">
        <div className="nav-brand">🛍️ Product Dashboard  Sabat ali  </div>
        <div className="nav-right">
          <span className="nav-user">👤 {user?.email}</span>
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <div className="dashboard-body">
        {/* Stats Cards */}
        <div className="stats-row">
          <div className="stat-card">
            <span className="stat-icon">📦</span>
            <div><div className="stat-value">{stats.total}</div><div className="stat-label">Total Products</div></div>
          </div>
          <div className="stat-card">
            <span className="stat-icon">🏷️</span>
            <div><div className="stat-value">{stats.categories}</div><div className="stat-label">Categories</div></div>
          </div>
          <div className="stat-card">
            <span className="stat-icon">💰</span>
            <div><div className="stat-value">PKR {(stats.totalValue / 1000).toFixed(0)}K</div><div className="stat-label">Inventory Value</div></div>
          </div>
          <div className="stat-card">
            <span className="stat-icon">✅</span>
            <div><div className="stat-value">{products.filter(p => p.stock > 0).length}</div><div className="stat-label">In Stock</div></div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="toolbar">
          <div className="toolbar-left">
            <input
              type="text"
              className="search-input"
              placeholder="🔍 Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button className="btn-add" onClick={openAdd}>➕ Add Product</button>
        </div>

        {/* Product Table */}
        {loading ? (
          <div className="loading-state">⏳ Loading products...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No products found</h3>
            <p>{search ? "Try a different search term." : "Click 'Add Product' to get started."}</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="product-table">
              <thead>
                <tr>
                  <th>#</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product, idx) => (
                  <tr key={product.id}>
                    <td className="td-index">{idx + 1}</td>
                    <td className="td-product">
                      <div className="product-img">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} onError={(e) => { e.target.style.display = "none"; }} />
                        ) : <span>📦</span>}
                      </div>
                      <div>
                        <div className="product-name">{product.name}</div>
                        <div className="product-desc">{product.description?.slice(0, 50)}{product.description?.length > 50 ? "..." : ""}</div>
                      </div>
                    </td>
                    <td><span className="category-tag">{product.category}</span></td>
                    <td className="td-price">{formatPrice(product.price)}</td>
                    <td className="td-stock">{product.stock}</td>
                    <td>{stockBadge(product.stock)}</td>
                    <td className="td-actions">
                      <button className="btn-edit" onClick={() => openEdit(product)}>✏️ Edit</button>
                      <button className="btn-delete" onClick={() => setDeleteConfirm(product)}>🗑️ Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="table-footer">
          Showing {filtered.length} of {products.length} products
        </div>
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.type === "success" ? "✅" : "❌"} {toast.msg}</div>
      )}

      {showModal && (
        <ProductModal
          product={editProduct}
          onClose={() => { setShowModal(false); setEditProduct(null); }}
          onSave={handleSave}
        />
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-icon">⚠️</div>
            <h3>Delete Product?</h3>
            <p>Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This cannot be undone.</p>
            <div className="confirm-actions">
              <button className="btn-cancel-confirm" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-delete-confirm" onClick={() => handleDelete(deleteConfirm.id)}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
