'use client';

import React, { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'; 

interface TopItem { key: string; count: number }
 
interface AnalyticsData {
  rangeDays: number;
  userTypesSummary: { distinctUsers: number; distinctGuests: number; totalDistinct: number };
  dailyPageViews: { date: string; count: number }[];
  dailyVisitors?: { date: string; count: number }[];
  topPages: TopItem[];
  topCategories: TopItem[];
  topSubcategories: TopItem[];
  topProducts: TopItem[];
  topReferrers?: TopItem[];
  topUserAgents?: TopItem[];
  funnel?: { pageViews: number; productViews: number; addToCart: number; purchases: number };
  conversionRates?: { productFromPage: number; cartFromProduct: number; purchaseFromPage: number };
  addToCartByUserType: { user: number; guest: number; total: number };
  addToCartByCategory?: TopItem[];
  deviceBreakdown?: { mobile: number; desktop: number };
  landingPagesTop?: TopItem[];
  exitPagesTop?: TopItem[];
  bounceRate?: number;
  averagePagesPerSession?: number;
  ordersSummary: { totalOrders: number; completed: number; byUserType: { user: number; guest: number }; revenue: number };
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(0);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      // const res = await fetch(`/api/admin/analytics?days=${days}`);
      let url = `/api/admin/analytics?days=${days}`;
      if (days === 0 || days === -1) {
        // Special handling for today and yesterday
        url = `/api/admin/analytics?days=1&offset=${days === -1 ? 1 : 0}`;
      }
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load analytics');
      setData(json);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnalytics(); }, [days]);

  // Map of productId -> product name for top products section
  const [productNames, setProductNames] = useState<Record<string, string>>({});
  useEffect(() => {
    const loadProductNames = async () => {
      if (!data?.topProducts?.length) return;
      const ids = data.topProducts.map(tp => tp.key);
      const missing = ids.filter(id => !productNames[id]);
      if (!missing.length) return;

      try {
        const results = await Promise.all(
          missing.map(async (id) => {
            try {
              const res = await fetch(`/api/admin/products/${id}`);
              const json = await res.json();
              const name = json?.product?.name || id;
              return { id, name };
            } catch {
              return { id, name: id };
            }
          })
        );
        setProductNames(prev => {
          const next = { ...prev };
          results.forEach(({ id, name }) => { next[id] = name; });
          return next;
        });
      } catch {
        // silently ignore; fallback to IDs
      }
    };
    loadProductNames();
  }, [data?.topProducts, productNames]);

  const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };
  const toBarData = (items: TopItem[], label = 'count') => items.map(i => ({ name: i.key, [label]: i.count }));
  // Use resolved product names when available for Top Products
  const toBarDataWithProductNames = (items: TopItem[], label = 'count') =>
    items.map(i => ({ name: productNames[i.key] || i.key, [label]: i.count }));
  const toBarDataWithNames = (items: TopItem[], label = 'count') =>
    items.map(i => ({ name: i.key, [label]: i.count }));
  const toBarDataWithHostname = (items: TopItem[], label = 'count') =>
    items.map(i => {
      let display = i.key;
      try {
        const u = new URL(i.key);
        display = u.hostname.replace('www.', '');
      } catch {
        display = i.key?.length > 28 ? i.key.slice(0, 25) + '…' : i.key;
      }
      return { name: display || 'Unknown', [label]: i.count };
    });
  const formatPercent = (v?: number) => `${Math.round(((v || 0) * 100))}%`;

  return (
    <AdminLayout title="Analytics">
      <div className="space-y-6">
        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">Range</div>
          <select
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value))}
            className="border rounded px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="0">Today</option>
            <option value="-1">Yesterday</option>
            {[7, 14, 30, 60, 90].map(d => (
              <option key={d} value={d}>{d} days</option>
              
            ))}
          </select>
        </div>

        {loading && (
          <div className="bg-white border rounded-lg p-6 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
            <div className="h-64 bg-gray-100 rounded" />
          </div>
        )}
        {error && <div className="text-red-600 bg-red-50 border border-red-200 rounded p-4">{error}</div>}

        {data && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-white border border-blue-100 rounded-lg p-5">
                <div className="text-sm text-gray-600">Distinct Users</div>
                <div className="text-3xl font-bold text-blue-700">{data.userTypesSummary.distinctUsers}</div>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-white border border-green-100 rounded-lg p-5">
                <div className="text-sm text-gray-600">Distinct Guests</div>
                <div className="text-3xl font-bold text-green-700">{data.userTypesSummary.distinctGuests}</div>
              </div>
              <div className="bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-lg p-5">
                <div className="text-sm text-gray-600">Total Distinct</div>
                <div className="text-3xl font-bold text-indigo-700">{data.userTypesSummary.totalDistinct}</div>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-white border border-amber-100 rounded-lg p-5">
                <div className="text-sm text-gray-600">Revenue</div>
                <div className="text-3xl font-bold text-amber-700">₹{(data.ordersSummary.revenue || 0).toLocaleString('en-IN')}</div>
              </div>
            </div>

            {/* Traffic Trends */}
            <div className="bg-white border rounded-lg p-4">
              <div className="text-lg font-semibold mb-3">Traffic Trends (Daily Page Views)</div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(data.dailyPageViews || []).map(dp => ({ date: formatDate(dp.date), count: dp.count }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daily Visitors */}
            <div className="bg-white border rounded-lg p-4">
              <div className="text-lg font-semibold mb-3">Daily Visitors (Distinct)</div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(data.dailyVisitors || []).map(dp => ({ date: formatDate(dp.date), count: dp.count }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="count" stroke="#16a34a" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              {(!data.dailyVisitors || data.dailyVisitors.length === 0) && (
                <div className="text-sm text-gray-500 mt-2">No visitor data in this range.</div>
              )}
            </div>

            {/* Breakdown Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Pages (Views)</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarData(data.topPages.slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Products (Views)</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarDataWithProductNames(data.topProducts.slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {/* Clickable list of product names opening product pages in a new tab */}
                <div className="mt-3 max-h-32 overflow-auto divide-y">
                  {data.topProducts.slice(0, 10).map(item => {
                    const name = productNames[item.key] || item.key;
                    return (
                      <div key={item.key} className="flex items-center justify-between py-1">
                        <a
                          href={`/product/${item.key}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:underline"
                          title={`Open ${name} in a new tab`}
                        >
                          {name}
                        </a>
                        <span className="text-sm text-gray-500">{item.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Landing and Exit Pages */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Landing Pages</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarData((data.landingPagesTop || []).slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {(!data.landingPagesTop || data.landingPagesTop.length === 0) && (
                  <div className="text-sm text-gray-500 mt-2">No landing page data available.</div>
                )}
              </div>
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Exit Pages</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarData((data.exitPagesTop || []).slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {(!data.exitPagesTop || data.exitPagesTop.length === 0) && (
                  <div className="text-sm text-gray-500 mt-2">No exit page data available.</div>
                )}
              </div>
            </div>

            {/* Referrers and User Agents */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Referrers</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarDataWithHostname((data.topReferrers || []).slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {(!data.topReferrers || data.topReferrers.length === 0) && (
                  <div className="text-sm text-gray-500 mt-2">No referrer data available.</div>
                )}
              </div>
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top User Agents</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={toBarData((data.topUserAgents || []).slice(0, 8))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {(!data.topUserAgents || data.topUserAgents.length === 0) && (
                  <div className="text-sm text-gray-500 mt-2">No user agent data available.</div>
                )}
              </div>
            </div>

            {/* Funnel and Conversion Rates */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Engagement Funnel</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Page Views</div>
                    <div className="text-xl font-semibold">{data.funnel?.pageViews ?? (data.dailyPageViews?.length || 0)}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Product Views</div>
                    <div className="text-xl font-semibold">{data.funnel?.productViews ?? 0}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Add to Cart</div>
                    <div className="text-xl font-semibold">{data.funnel?.addToCart ?? data.addToCartByUserType.total}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Purchases</div>
                    <div className="text-xl font-semibold">{data.funnel?.purchases ?? data.ordersSummary.completed}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border rounded-lg p-4 col-span-2">
                <div className="text-lg font-semibold mb-3">Conversion Rates</div>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                      <span>Product From Page</span>
                      <span>{formatPercent(data.conversionRates?.productFromPage)}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded">
                      <div className="h-2 bg-blue-600 rounded" style={{ width: formatPercent(data.conversionRates?.productFromPage) }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                      <span>Cart From Product</span>
                      <span>{formatPercent(data.conversionRates?.cartFromProduct)}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded">
                      <div className="h-2 bg-green-600 rounded" style={{ width: formatPercent(data.conversionRates?.cartFromProduct) }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                      <span>Purchase From Page</span>
                      <span>{formatPercent(data.conversionRates?.purchaseFromPage)}</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded">
                      <div className="h-2 bg-amber-600 rounded" style={{ width: formatPercent(data.conversionRates?.purchaseFromPage) }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bounce & Session Stats + Device Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Session Quality</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Bounce Rate</div>
                    <div className="text-xl font-semibold">{formatPercent(data.bounceRate)}</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded">
                    <div className="text-xs text-gray-500">Avg Pages/Session</div>
                    <div className="text-xl font-semibold">{data.averagePagesPerSession ?? 0}</div>
                  </div>
                </div>
              </div>
              <div className="bg-white border rounded-lg p-4 col-span-2">
                <div className="text-lg font-semibold mb-3">Device Breakdown</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip />
                      <Legend />
                      <Pie
                        data={[
                          { name: 'Mobile', value: data.deviceBreakdown?.mobile || 0 },
                          { name: 'Desktop', value: data.deviceBreakdown?.desktop || 0 },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        label
                      >
                        {COLORS.slice(0, 2).map((c, idx) => (
                          <Cell key={`dev-${idx}`} fill={c} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Categories (Views)</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    {/* <BarChart data={toBarData(data.topCategories.slice(0, 10))}> */}
                    <BarChart data={toBarDataWithNames(data.topCategories.slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Top Subcategories (Views)</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    {/* <BarChart data={toBarData(data.topSubcategories.slice(0, 10))}> */}
                    <BarChart data={toBarDataWithNames(data.topSubcategories.slice(0, 10))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Add to Cart by Category */}
            <div className="bg-white border rounded-lg p-4">
              <div className="text-lg font-semibold mb-3">Add to Cart by Category</div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={toBarData((data.addToCartByCategory || []).slice(0, 10))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {(!data.addToCartByCategory || data.addToCartByCategory.length === 0) && (
                <div className="text-sm text-gray-500 mt-2">No add-to-cart category data available.</div>
              )}
            </div>

            {/* User Type Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Add to Cart by User Type</div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip />
                      <Legend />
                      <Pie
                        data={[
                          { name: 'Users', value: data.addToCartByUserType.user },
                          { name: 'Guests', value: data.addToCartByUserType.guest },
                        ]}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        label
                      >
                        {COLORS.slice(0, 2).map((c, idx) => (
                          <Cell key={`cell-${idx}`} fill={c} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white border rounded-lg p-4">
                <div className="text-lg font-semibold mb-3">Orders Summary</div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-gray-50 rounded">
                    <div className="text-sm text-gray-500">Total Orders</div>
                    <div className="text-2xl font-semibold">{data.ordersSummary.totalOrders}</div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded">
                    <div className="text-sm text-gray-500">Completed</div>
                    <div className="text-2xl font-semibold">{data.ordersSummary.completed}</div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded">
                    <div className="text-sm text-gray-500">By User Type</div>
                    <div className="text-sm text-gray-700">Users: {data.ordersSummary.byUserType.user}</div>
                    <div className="text-sm text-gray-700">Guests: {data.ordersSummary.byUserType.guest}</div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}