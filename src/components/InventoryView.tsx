import React, { useMemo, useState } from 'react';
import { Edit2, Package, Plus, Search, Trash2 } from 'lucide-react';
import {
  formatPkr,
  removeProduct,
  upsertProduct,
} from '../services/firestoreService';
import { useAppSelector } from '../store';
import type { Product, ProductUnit } from '../types/domain';

const UNITS: ProductUnit[] = ['kg', 'litre', 'pack', 'bag', 'bottle', 'piece', 'carton', 'dozen'];

export const InventoryView: React.FC = () => {
  const uid = useAppSelector((s) => s.auth.uid);
  const products = useAppSelector((s) => s.inventory.products);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [urduName, setUrduName] = useState('');
  const [aliasesStr, setAliasesStr] = useState('');
  const [category, setCategory] = useState('Staples');
  const [unit, setUnit] = useState<ProductUnit>('kg');
  const [stockQty, setStockQty] = useState('10');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [costPricePkr, setCostPricePkr] = useState('100');
  const [sellingPricePkr, setSellingPricePkr] = useState('120');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterMode === 'low' && p.stockQty > p.reorderLevel) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.urduName || '').toLowerCase().includes(q) ||
        p.aliases.some((a) => a.toLowerCase().includes(q)) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, filterMode]);

  const openAddForm = () => {
    setEditingId('');
    setName('');
    setUrduName('');
    setAliasesStr('');
    setCategory('Staples');
    setUnit('kg');
    setStockQty('10');
    setReorderLevel('5');
    setCostPricePkr('100');
    setSellingPricePkr('120');
    setShowForm(true);
  };

  const openEditForm = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setUrduName(p.urduName);
    setAliasesStr(p.aliases.join(', '));
    setCategory(p.category);
    setUnit(p.unit);
    setStockQty(String(p.stockQty));
    setReorderLevel(String(p.reorderLevel));
    setCostPricePkr(String(p.costPricePkr));
    setSellingPricePkr(String(p.sellingPricePkr));
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !name.trim()) return;
    setSaving(true);
    try {
      await upsertProduct(uid, {
        id: editingId || `prod_${name.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 24)}_${Date.now().toString().slice(-4)}`,
        name: name.trim(),
        urduName: urduName.trim(),
        aliases: aliasesStr
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        category: category.trim() || 'General',
        unit,
        stockQty: Math.max(0, Number(stockQty) || 0),
        reorderLevel: Math.max(0, Number(reorderLevel) || 0),
        costPricePkr: Math.max(0, Number(costPricePkr) || 0),
        sellingPricePkr: Math.max(0, Number(sellingPricePkr) || 0),
      });
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!uid) return;
    await removeProduct(uid, id);
  };

  const lowCount = products.filter((p) => p.stockQty <= p.reorderLevel).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inventory Catalog</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {products.length} items · {lowCount} low-stock alert(s) · Urdu &amp; Roman Urdu aliases
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            {editingId ? 'Edit Product' : 'Add New Product'}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Product Name</label>
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sugar (White)"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Urdu Name</label>
              <input
                type="text"
                value={urduName}
                onChange={(e) => setUrduName(e.target.value)}
                placeholder="چینی"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Roman Urdu Aliases (comma separated)
              </label>
              <input
                type="text"
                value={aliasesStr}
                onChange={(e) => setAliasesStr(e.target.value)}
                placeholder="cheeni, chini, kand"
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ProductUnit)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-emerald-700 focus:outline-none"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Stock Qty</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Cost Price (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={costPricePkr}
                onChange={(e) => setCostPricePkr(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Selling Price (PKR)
              </label>
              <input
                type="number"
                min="0"
                value={sellingPricePkr}
                onChange={(e) => setSellingPricePkr(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Reorder Alert Level
              </label>
              <input
                type="number"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm tabular-nums focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filterMode === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Items ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('low')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
              filterMode === 'low' ? 'bg-white text-amber-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            Low Stock ({lowCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cheeni, rice, oil..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Package className="mx-auto h-7 w-7 text-slate-300" />
            <p className="text-sm text-slate-500">No inventory items match your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category / Aliases</th>
                  <th className="px-5 py-3 text-right">Stock</th>
                  <th className="px-5 py-3 text-right">Cost</th>
                  <th className="px-5 py-3 text-right">Sell Price</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredProducts.map((p) => {
                  const isLow = p.stockQty <= p.reorderLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        {p.urduName && <p className="text-xs text-slate-500">{p.urduName}</p>}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {p.category}
                        {p.aliases.length > 0 ? ` · ${p.aliases.join(', ')}` : ''}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {p.stockQty} {p.unit}
                      </td>
                      <td className="px-5 py-3 text-right text-slate-600 whitespace-nowrap">
                        {formatPkr(p.costPricePkr)}
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-slate-900 whitespace-nowrap">
                        {formatPkr(p.sellingPricePkr)}
                      </td>
                      <td className="px-5 py-3 text-xs font-medium whitespace-nowrap">
                        <span className={isLow ? 'text-amber-700' : 'text-emerald-700'}>
                          {isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
