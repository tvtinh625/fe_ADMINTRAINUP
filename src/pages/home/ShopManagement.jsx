import React, { useState, useEffect, useMemo } from "react";
import { Search, Edit, Trash2 } from "lucide-react";
import { message, Spin } from "antd";
import shopService from "../../services/shopService";
import "../../styles/pages/home/ShopManagement.scss";

const ITEMS_PER_PAGE = 8;

export default function ShopManagement() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  /* ======================= LOAD SHOPS ====================== */
  const fetchShops = async () => {
    setLoading(true);
    try {
      const data = await shopService.getAllShops();
      // service now normalizes response; ensure we have an array
      console.debug("[ShopManagement] fetched raw:", data);
      const shopsArray = Array.isArray(data) ? data : data?.data ?? [];
      setShops(shopsArray);
    
    } catch (error) {
      console.error("Fetch shops error:", error);
      message.error("Lấy danh sách cửa hàng thất bại!");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  /* ====================== FILTER + SORT ====================== */
  const filteredShops = useMemo(() => {
    const term = searchTerm.toLowerCase();

    let result = shops.filter((shop) => {
      const addr = shop.addressEntity || shop.address || {};
      return [shop.id, shop.name, addr.street, addr.ward, addr.district, addr.province]
        .some((v) => v && v.toString().toLowerCase().includes(term));
    });

    if (sortConfig.key) {
      result.sort((a, b) => {
        const addrA = a.addressEntity || a.address || {};
        const addrB = b.addressEntity || b.address || {};
        const aVal = (a[sortConfig.key] || addrA[sortConfig.key] || "").toString();
        const bVal = (b[sortConfig.key] || addrB[sortConfig.key] || "").toString();
        return sortConfig.direction === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      });
    }

    return result;
  }, [shops, searchTerm, sortConfig]);

  const totalPages = Math.ceil(filteredShops.length / ITEMS_PER_PAGE);
  const paginatedShops = filteredShops.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  /* ========================== SORT ========================== */
  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  /* ========================== ACTIONS ======================= */
  const handleEdit = (shop) => message.info("Chức năng edit chưa triển khai");
  const handleDelete = (shopId) => {
    if (window.confirm("Bạn có chắc muốn xóa cửa hàng này?")) {
      message.info("Chức năng delete chưa triển khai");
    }
  };

  return (
    <div className="shop-management">
      {/* Header */}
      <div className="shop-management__header">
        <h1>Quản lý cửa hàng</h1>
        <p>Quản lý {filteredShops.length} cửa hàng</p>
      </div>

      {/* Search */}
      <div className="shop-management__filters">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Tìm kiếm ID, tên, địa chỉ..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
      </div>

      {/* Table */}
      <Spin spinning={loading} tip="Đang tải..." size="large">
        <div style={{ minHeight: 250 }}>
          <table className="shop-table">
            <thead>
              <tr>
                {["id", "name", "street", "ward", "district", "province"].map((key) => (
                  <th key={key} onClick={() => handleSort(key)}>
                    {key.charAt(0).toUpperCase() + key.slice(1)}
                    {sortConfig.key === key && (sortConfig.direction === "asc" ? " ▲" : " ▼")}
                  </th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedShops.length > 0 ? (
                paginatedShops.map((shop) => {
                  const addr = shop.addressEntity || shop.address || {};
                  return (
                    <tr key={shop.id}>
                      <td>{shop.id || "-"}</td>
                      <td>{shop.name || "-"}</td>
                      <td>{addr.street || "-"}</td>
                      <td>{addr.ward || "-"}</td>
                      <td>{addr.district || "-"}</td>
                      <td>{addr.province || "-"}</td>
                      <td>
                        <button className="action-btn edit" onClick={() => handleEdit(shop)}>
                          <Edit size={16} />
                        </button>
                        <button className="action-btn delete" onClick={() => handleDelete(shop.id)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center" }}>
                    Không có dữ liệu
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Spin>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
            Trước
          </button>
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentPage(i + 1)}
              style={{ fontWeight: currentPage === i + 1 ? "bold" : "normal" }}
            >
              {i + 1}
            </button>
          ))}
          <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
            Sau
          </button>
        </div>
      )}
    </div>
  );
}
