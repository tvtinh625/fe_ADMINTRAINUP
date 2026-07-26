import React, { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  DollarSign,
  ShoppingCart,
  CheckCircle,
  XCircle,
  Filter,
  Package,
  Tag as TagIcon,
  List,
} from "lucide-react";
import { Modal, Table, Tag, Input } from "antd";
import revenueService from "../../services/revenueService";
import categoryService from "../../services/categoryService";
import productService from "../../services/productService";
import orderService from "../../services/orderService";
import "../../styles/pages/home/Home.scss";

export default function RevenueStatistics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [groupBy, setGroupBy] = useState("day");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  // All orders stored for client-side fallback calculations & modal
  const [allOrders, setAllOrders] = useState([]);

  // Modal State for Order Detail List
  const [orderModalVisible, setOrderModalVisible] = useState(false);
  const [orderModalTitle, setOrderModalTitle] = useState("");
  const [modalFilterType, setModalFilterType] = useState("ALL_REVENUE");
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearchText, setOrderSearchText] = useState("");

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  const fetchFilterOptions = async () => {
    try {
      const [catRes, prodRes, ordersList] = await Promise.all([
        categoryService.getAll().catch(() => null),
        productService.getAllProducts().catch(() => null),
        orderService.getAllOrders().catch(() => []),
      ]);

      if (catRes) {
        const catList = catRes.data?.data || catRes.data || [];
        setCategories(Array.isArray(catList) ? catList : []);
      }

      if (prodRes) {
        const prodList = prodRes.data?.data || prodRes.data || [];
        setProducts(Array.isArray(prodList) ? prodList : []);
      }

      if (Array.isArray(ordersList)) {
        setAllOrders(ordersList);
      }
    } catch (err) {
      console.error("[RevenueStatistics] Error fetching filter options:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, [groupBy, selectedCategory, selectedProduct]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await revenueService.getRevenueSummary(from, to, groupBy, selectedCategory, selectedProduct);
      if (res) {
        setData(res);
      }
    } catch (error) {
      console.error("Error fetching revenue data", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = () => {
    fetchData();
  };

  const fetchOrdersForModal = async (filterType, title) => {
    setModalFilterType(filterType);
    setOrderModalTitle(title);
    setOrderModalVisible(true);
    setLoadingOrders(true);
    try {
      const list = await orderService.getAllOrders();
      setAllOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Error fetching orders list:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount || 0);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? dateStr : date.toLocaleString("vi-VN");
  };

  if (loading && !data) {
    return <div style={{ padding: "30px", color: "#64748b" }}>Đang tải dữ liệu thống kê...</div>;
  }

  if (!data) {
    return <div style={{ padding: "30px", color: "#64748b" }}>Không có dữ liệu thống kê.</div>;
  }

  // Map category IDs to Category Names
  const categoryMap = {};
  categories.forEach((c) => {
    const key = c.maLoai || c.id || c._id;
    categoryMap[key] = c.tenLoai || c.name;
  });

  // Map product IDs to Category IDs and Product Names
  const productCategoryMap = {};
  const productNameMap = {};
  products.forEach((p) => {
    const pKey = p.id || p._id;
    productCategoryMap[pKey] = p.categoryId;
    productNameMap[pKey] = p.name || p.productName;
  });

  // 1. Data Phương thức thanh toán
  const paymentData = data.revenueByPayment
    ? Object.keys(data.revenueByPayment).map((key) => ({
        name: key === "COD" ? "Thanh toán khi nhận hàng" : (key === "ONLINE" || key === "PAYOS" ? "Thanh toán Online" : key),
        value: data.revenueByPayment[key],
      }))
    : [];

  // 2. Data Doanh thu theo Danh mục (dùng backend hoặc fallback client-side)
  let categoryData = [];
  if (data.revenueByCategory && Object.keys(data.revenueByCategory).length > 0) {
    categoryData = Object.keys(data.revenueByCategory).map((key) => ({
      name: key,
      value: data.revenueByCategory[key],
    }));
  } else {
    // Fallback client-side calculation from allOrders
    const catMap = {};
    allOrders.forEach((o) => {
      if (o.status === "DELIVERED" || o.status === "CONFIRMED") {
        if (o.items) {
          o.items.forEach((it) => {
            const pId = it.productId;
            const catId = productCategoryMap[pId];
            const catName = catId ? (categoryMap[catId] || "Danh mục khác") : "Danh mục khác";
            const itemTotal = it.subtotal || (it.price * it.quantity) || 0;

            if (!selectedCategory || catId === selectedCategory) {
              catMap[catName] = (catMap[catName] || 0) + itemTotal;
            }
          });
        }
      }
    });
    categoryData = Object.keys(catMap).map((k) => ({ name: k, value: catMap[k] }));
  }

  // 3. Data Doanh thu theo Sản phẩm (Top 8 - dùng backend hoặc fallback client-side)
  let productData = [];
  if (data.revenueByProduct && Object.keys(data.revenueByProduct).length > 0) {
    productData = Object.keys(data.revenueByProduct)
      .map((key) => ({
        name: key.length > 18 ? key.substring(0, 16) + "..." : key,
        fullName: key,
        revenue: data.revenueByProduct[key],
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  } else {
    // Fallback client-side calculation from allOrders
    const prodMap = {};
    allOrders.forEach((o) => {
      if (o.status === "DELIVERED" || o.status === "CONFIRMED") {
        if (o.items) {
          o.items.forEach((it) => {
            const pId = it.productId;
            const catId = productCategoryMap[pId];
            if (selectedCategory && catId !== selectedCategory) return;
            if (selectedProduct && pId !== selectedProduct) return;

            const pName = it.productName || productNameMap[pId] || "Sản phẩm khác";
            const itemTotal = it.subtotal || (it.price * it.quantity) || 0;
            prodMap[pName] = (prodMap[pName] || 0) + itemTotal;
          });
        }
      }
    });
    productData = Object.keys(prodMap)
      .map((k) => ({
        name: k.length > 18 ? k.substring(0, 16) + "..." : k,
        fullName: k,
        revenue: prodMap[k],
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d", "#ffc658", "#ff7300"];

  // Filter orders in Modal based on category, product, card status & search input
  const getFilteredModalOrders = () => {
    return allOrders.filter((order) => {
      // 1. Category / Product Filter
      if (selectedProduct) {
        const hasProd = order.items?.some((it) => it.productId === selectedProduct);
        if (!hasProd) return false;
      } else if (selectedCategory) {
        const targetProdIds = products.filter((p) => p.categoryId === selectedCategory).map((p) => p.id || p._id || p.maLoai);
        const hasCatProd = order.items?.some((it) => targetProdIds.includes(it.productId));
        if (!hasCatProd) return false;
      }

      // 2. Status Filter
      if (modalFilterType === "ALL_REVENUE" || modalFilterType === "COMPLETED") {
        const isRevenueStatus = order.status === "DELIVERED" || order.status === "CONFIRMED";
        if (!isRevenueStatus) return false;
      } else if (modalFilterType === "CANCELLED") {
        if (order.status !== "CANCELLED") return false;
      }

      // 3. Search Text Filter
      if (orderSearchText.trim()) {
        const query = orderSearchText.toLowerCase();
        const matchNumber = (order.orderNumber || order.id || "").toLowerCase().includes(query);
        const matchName = (order.shippingAddress?.recipientName || "").toLowerCase().includes(query);
        const matchPhone = (order.shippingAddress?.phone || "").toLowerCase().includes(query);
        return matchNumber || matchName || matchPhone;
      }

      return true;
    });
  };

  const modalOrdersList = getFilteredModalOrders();
  const modalTotalValue = modalOrdersList.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  // Table Columns for Order Modal
  const modalColumns = [
    {
      title: "Mã đơn hàng",
      dataIndex: "orderNumber",
      key: "orderNumber",
      render: (text, record) => (
        <span style={{ fontWeight: 600, color: "#2563eb" }}>{text || record.id || "---"}</span>
      ),
    },
    {
      title: "Khách hàng",
      dataIndex: "shippingAddress",
      key: "customer",
      render: (addr) => (
        <div>
          <div style={{ fontWeight: 600 }}>{addr?.recipientName || "Khách hàng"}</div>
          <div style={{ fontSize: "11px", color: "#64748b" }}>{addr?.phone || "Chưa có SĐT"}</div>
        </div>
      ),
    },
    {
      title: "Ngày đặt",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => formatDate(date),
    },
    {
      title: "Thanh toán",
      dataIndex: "paymentMethod",
      key: "paymentMethod",
      render: (pm) => (
        <Tag color={pm === "COD" ? "blue" : "purple"}>
          {pm === "COD" ? "Thanh toán COD" : "Online / PayOS"}
        </Tag>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        let color = "default";
        let text = status;
        if (status === "DELIVERED" || status === "CONFIRMED") {
          color = "green";
          text = "Đã giao / Thành công";
        } else if (status === "CANCELLED") {
          color = "red";
          text = "Đã hủy";
        } else if (status === "PENDING") {
          color = "gold";
          text = "Chờ xác nhận";
        }
        return <Tag color={color}>{text}</Tag>;
      },
    },
    {
      title: "Tổng tiền",
      dataIndex: "totalAmount",
      key: "totalAmount",
      align: "right",
      render: (amount) => (
        <span style={{ fontWeight: 700, color: "#0f172a" }}>{formatCurrency(amount)}</span>
      ),
    },
  ];

  return (
    <div className="admin-home">
      {/* Header & Filter Bar */}
      <div className="dashboard-header" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1>Thống kê Doanh thu &amp; Phân tích</h1>
          <button
            onClick={handleFilter}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 20px",
              backgroundColor: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            <Filter size={16} /> Áp dụng lọc
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "12px",
            background: "#1e293b",
            padding: "16px",
            borderRadius: "12px",
            border: "1px solid #334155",
          }}
        >
          {/* Từ ngày */}
          <div>
            <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>Từ ngày</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="form-control"
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #475569", background: "#0f172a", color: "#fff" }}
            />
          </div>

          {/* Đến ngày */}
          <div>
            <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>Đến ngày</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="form-control"
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #475569", background: "#0f172a", color: "#fff" }}
            />
          </div>

          {/* Theo thời gian */}
          <div>
            <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>Gom nhóm</label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="form-control"
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #475569", background: "#0f172a", color: "#fff" }}
            >
              <option value="day">Theo ngày</option>
              <option value="month">Theo tháng</option>
              <option value="year">Theo năm</option>
            </select>
          </div>

          {/* Lọc danh mục */}
          <div>
            <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              <TagIcon size={12} style={{ display: "inline", marginRight: "4px" }} /> Danh mục
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedProduct("");
              }}
              className="form-control"
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #475569", background: "#0f172a", color: "#fff" }}
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => {
                const val = c.maLoai || c.id || c._id;
                const name = c.tenLoai || c.name || val;
                return (
                  <option key={val} value={val}>
                    {name}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Lọc sản phẩm */}
          <div>
            <label style={{ fontSize: "12px", color: "#94a3b8", display: "block", marginBottom: "4px" }}>
              <Package size={12} style={{ display: "inline", marginRight: "4px" }} /> Sản phẩm
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="form-control"
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #475569", background: "#0f172a", color: "#fff" }}
            >
              <option value="">Tất cả sản phẩm</option>
              {products
                .filter((p) => !selectedCategory || p.categoryId === selectedCategory)
                .map((p) => {
                  const val = p.id || p._id;
                  const name = p.name || p.productName || val;
                  return (
                    <option key={val} value={val}>
                      {name}
                    </option>
                  );
                })}
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Clickable Stats Cards */}
      <div className="stats-grid" style={{ marginTop: "20px" }}>
        {/* Card 1: Tổng doanh thu */}
        <div
          className="stat-card"
          onClick={() => fetchOrdersForModal("ALL_REVENUE", `Chi tiết đơn hàng doanh thu ${selectedProduct ? "(Theo sản phẩm)" : selectedCategory ? "(Theo danh mục)" : ""}`)}
          style={{ cursor: "pointer", transition: "all 0.2s" }}
          title="Bấm để xem danh sách chi tiết các đơn hàng"
        >
          <div className="stat-icon" style={{ backgroundColor: "#e0f2fe", color: "#0ea5e9" }}>
            <DollarSign size={24} />
          </div>
          <div className="stat-info">
            <p className="stat-label">Tổng doanh thu (Bấm để xem)</p>
            <h2 className="stat-value">{formatCurrency(data.totalRevenue)}</h2>
          </div>
        </div>

        {/* Card 2: Đơn hoàn thành */}
        <div
          className="stat-card"
          onClick={() => fetchOrdersForModal("COMPLETED", `Danh sách Đơn hoàn thành ${selectedProduct ? "(Theo sản phẩm)" : selectedCategory ? "(Theo danh mục)" : ""}`)}
          style={{ cursor: "pointer", transition: "all 0.2s" }}
          title="Bấm để xem danh sách đơn hàng hoàn thành"
        >
          <div className="stat-icon" style={{ backgroundColor: "#fef3c7", color: "#d97706" }}>
            <ShoppingCart size={24} />
          </div>
          <div className="stat-info">
            <p className="stat-label">Đơn hoàn thành (Bấm để xem)</p>
            <h2 className="stat-value">{data.completedOrders}</h2>
          </div>
        </div>

        {/* Card 3: AOV */}
        <div
          className="stat-card"
          onClick={() => fetchOrdersForModal("ALL_REVENUE", `Chi tiết Giá trị Trung bình Đơn ${selectedProduct ? "(Theo sản phẩm)" : selectedCategory ? "(Theo danh mục)" : ""}`)}
          style={{ cursor: "pointer", transition: "all 0.2s" }}
          title="Bấm để xem danh sách đơn hàng"
        >
          <div className="stat-icon" style={{ backgroundColor: "#fce7f3", color: "#db2777" }}>
            <CheckCircle size={24} />
          </div>
          <div className="stat-info">
            <p className="stat-label">AOV (Giá trị TB đơn)</p>
            <h2 className="stat-value">{formatCurrency(data.avgOrderValue)}</h2>
          </div>
        </div>

        {/* Card 4: Đơn đã hủy */}
        <div
          className="stat-card"
          onClick={() => fetchOrdersForModal("CANCELLED", `Danh sách Đơn đã Hủy ${selectedProduct ? "(Theo sản phẩm)" : selectedCategory ? "(Theo danh mục)" : ""}`)}
          style={{ cursor: "pointer", transition: "all 0.2s" }}
          title="Bấm để xem danh sách đơn hàng đã hủy"
        >
          <div className="stat-icon" style={{ backgroundColor: "#fee2e2", color: "#ef4444" }}>
            <XCircle size={24} />
          </div>
          <div className="stat-info">
            <p className="stat-label">Đơn đã hủy (Bấm để xem)</p>
            <h2 className="stat-value">{data.cancelledOrders}</h2>
          </div>
        </div>
      </div>

      {/* Main Charts Row 1: Line Chart & Payment Method */}
      <div className="charts-grid-three" style={{ marginTop: "24px", display: "grid", gridTemplateColumns: "2fr 1fr", gap: "20px" }}>
        {/* Biểu đồ doanh thu theo thời gian */}
        <div className="chart-card">
          <h3 className="chart-title">Biểu đồ Doanh thu ({groupBy === "day" ? "Ngày" : groupBy === "month" ? "Tháng" : "Năm"})</h3>
          <div style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <LineChart data={data.revenueByDate} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis tickFormatter={(value) => `${value / 1000000}M`} stroke="#94a3b8" />
                <RechartsTooltip formatter={(value) => formatCurrency(value)} contentStyle={{ background: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#3b82f6" strokeWidth={3} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Biểu đồ phương thức thanh toán */}
        <div className="chart-card">
          <h3 className="chart-title">Phương thức thanh toán</h3>
          <div style={{ width: "100%", height: 320 }}>
            {paymentData.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={paymentData} cx="50%" cy="50%" outerRadius={90} fill="#8884d8" dataKey="value" label={(entry) => entry.name}>
                    {paymentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value) => formatCurrency(value)} contentStyle={{ background: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#94a3b8" }}>Chưa có dữ liệu</div>
            )}
          </div>
        </div>
      </div>

      {/* Main Charts Row 2: Revenue by Product & Revenue by Category */}
      <div className="charts-grid-three" style={{ marginTop: "24px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        {/* Biểu đồ Doanh thu theo Sản phẩm */}
        <div className="chart-card">
          <h3 className="chart-title">Top Doanh Thu Theo Sản Phẩm</h3>
          <div style={{ width: "100%", height: 320 }}>
            {productData.length > 0 ? (
              <ResponsiveContainer>
                <BarChart data={productData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" angle={-25} textAnchor="end" interval={0} fontSize={11} />
                  <YAxis tickFormatter={(val) => `${val / 1000000}M`} stroke="#94a3b8" />
                  <RechartsTooltip formatter={(val) => formatCurrency(val)} contentStyle={{ background: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
                  <Bar dataKey="revenue" name="Doanh thu (VND)" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#94a3b8" }}>Chưa có dữ liệu sản phẩm</div>
            )}
          </div>
        </div>

        {/* Biểu đồ Doanh thu theo Danh mục */}
        <div className="chart-card">
          <h3 className="chart-title">Doanh Thu Theo Danh Mục</h3>
          <div style={{ width: "100%", height: 320 }}>
            {categoryData.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={95} fill="#8884d8" dataKey="value" label={(entry) => entry.name}>
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-cat-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(val) => formatCurrency(val)} contentStyle={{ background: "#0f172a", border: "1px solid #334155", color: "#fff" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#94a3b8" }}>Chưa có dữ liệu danh mục</div>
            )}
          </div>
        </div>
      </div>

      {/* Modal View Detailed Orders List */}
      <Modal
        title={
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "16px", fontWeight: "700" }}>
            <List size={20} color="#2563eb" /> {orderModalTitle}
          </div>
        }
        open={orderModalVisible}
        onCancel={() => setOrderModalVisible(false)}
        footer={[
          <div key="footer-summary" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <div style={{ fontWeight: 600, color: "#64748b" }}>
              Số lượng: <span style={{ color: "#2563eb" }}>{modalOrdersList.length}</span> đơn hàng
            </div>
            <div style={{ fontWeight: 700, fontSize: "15px", color: "#0f172a" }}>
              Tổng tiền: <span style={{ color: "#16a34a" }}>{formatCurrency(modalTotalValue)}</span>
            </div>
          </div>,
        ]}
        width={960}
      >
        <div style={{ marginBottom: "16px", display: "flex", justifyContent: "space-between", gap: "12px" }}>
          <Input
            placeholder="Tìm theo Mã đơn, Tên khách hàng hoặc SĐT..."
            value={orderSearchText}
            onChange={(e) => setOrderSearchText(e.target.value)}
            style={{ width: "340px" }}
            allowClear
          />
        </div>

        <Table
          dataSource={modalOrdersList}
          columns={modalColumns}
          rowKey={(r) => r.id || r.orderNumber}
          loading={loadingOrders}
          pagination={{ pageSize: 6 }}
        />
      </Modal>
    </div>
  );
}
