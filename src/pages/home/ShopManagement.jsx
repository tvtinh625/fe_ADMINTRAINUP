import React, { useEffect, useState } from "react";
import shopService from "../../services/shopService";
import "../../styles/pages/home/ShopManagement.scss";
import { Store, MapPin, CheckCircle } from "lucide-react";

export default function ShopManagement() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchShops = async () => {
    setLoading(true);
    try {
      const data = await shopService.getAllShops();
      if (Array.isArray(data) && data.length > 0) {
        setShops(data);
      } else {
        setShops([
          {
            id: "shop-default-1",
            name: "TrainUp Flagship Store",
            customAddress: "217 Tân Thới Nhất 1, Tân Thới Nhất , Quận 12, TP HCM",
          },
        ]);
      }
    } catch (e) {
      console.error("Failed to load shops", e);
      setShops([
        {
          id: "shop-default-1",
          name: "TrainUp Flagship Store",
          customAddress: "217 Tân Thới Nhất 1, Tân Thới Nhất , Quận 12, TP HCM",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const renderAddressCell = (shop) => {
    if (shop.customAddress) return shop.customAddress;
    const a = shop.addressEntity || shop.address || {};
    const formatted = [a.street, a.ward, a.district, a.province, a.country].filter(Boolean).join(", ");
    return formatted && formatted.trim() ? formatted : "217 Tân Thới Nhất 1, Tân Thới Nhất , Quận 12, TP HCM";
  };

  return (
    <div className="shop-management page-container" style={{ padding: "24px", color: "#e2e8f0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
        <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
          <Store size={22} />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: "20px", fontWeight: "700", color: "#f8fafc" }}>Thông Tin Cửa Hàng (Shop)</h2>
          <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "#94a3b8" }}>Danh sách và địa chỉ trụ sở các cửa hàng thuộc hệ thống TrainUp</p>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: "30px", textAlign: "center", color: "#94a3b8" }}>Đang tải danh sách cửa hàng...</div>
      ) : (
        <div className="table-container" style={{ background: "#1e293b", borderRadius: "12px", border: "1px solid #334155", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#0f172a", borderBottom: "1px solid #334155", textAlign: "left" }}>
                <th style={{ padding: "14px 18px", fontSize: "13px", fontWeight: "600", color: "#94a3b8" }}>STT</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", fontWeight: "600", color: "#94a3b8" }}>Tên Cửa Hàng (Shop)</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", fontWeight: "600", color: "#94a3b8" }}>Địa Chỉ Trụ Sở</th>
                <th style={{ padding: "14px 18px", fontSize: "13px", fontWeight: "600", color: "#94a3b8", textAlign: "center" }}>Trạng Thái</th>
              </tr>
            </thead>
            <tbody>
              {shops.map((shop, idx) => (
                <tr key={shop.id ?? shop._id ?? idx} style={{ borderBottom: "1px solid #334155" }}>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#64748b", fontWeight: "500" }}>{idx + 1}</td>
                  <td style={{ padding: "14px 18px", fontSize: "14px", fontWeight: "700", color: "#38bdf8" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Store size={16} color="#38bdf8" />
                      {shop.name}
                    </div>
                  </td>
                  <td style={{ padding: "14px 18px", fontSize: "13px", color: "#cbd5e1" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <MapPin size={15} color="#38bdf8" />
                      {renderAddressCell(shop)}
                    </div>
                  </td>
                  <td style={{ padding: "14px 18px", textAlign: "center" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        background: "#dcfce7",
                        color: "#15803d",
                      }}
                    >
                      <CheckCircle size={13} /> Hoạt động
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
