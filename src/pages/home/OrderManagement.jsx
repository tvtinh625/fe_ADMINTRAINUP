import React, { useState } from "react";
import {
  Table,
  Tag,
  Button,
  Drawer,
  Descriptions,
  Divider,
  Select,
  Input,
  Tooltip,
} from "antd";
import { EyeOutlined } from "@ant-design/icons";
import "../../styles/pages/home/OrderManagement.scss";

const { Option } = Select;

export default function OrderManagement() {
  // ---------------------------
  // MOCK DATA
  // ---------------------------
  const mockOrders = [
    {
      orderId: 1,
      orderCode: "ORD-001",
      customerName: "Nguyễn Văn A",
      customerPhone: "0900000000",
      customerEmail: "a@gmail.com",
      shippingAddress: "123 Lê Lợi, Q1, TP.HCM",
      note: "Giao trong giờ hành chính",
      totalAmount: 350000,
      status: "PENDING",
      createdAt: "2025-02-16 08:30",
      items: [
        {
          productId: 10,
          productName: "Whey Gold Standard",
          sizeName: "2kg",
          flavorName: "Chocolate",
          quantity: 1,
          price: 150000,
          totalPrice: 150000,
        },
        {
          productId: 22,
          productName: "BCAA Powder",
          sizeName: "500g",
          flavorName: "Dưa hấu",
          quantity: 2,
          price: 100000,
          totalPrice: 200000,
        },
      ],
    },
    {
      orderId: 2,
      orderCode: "ORD-002",
      customerName: "Trần Thị B",
      customerPhone: "0911111111",
      customerEmail: "b@gmail.com",
      shippingAddress: "Đà Nẵng",
      note: "",
      totalAmount: 520000,
      status: "SHIPPING",
      createdAt: "2025-02-17 10:45",
      items: [
        {
          productId: 33,
          productName: "Pre-Workout",
          sizeName: "300g",
          flavorName: "Cam",
          quantity: 1,
          price: 250000,
          totalPrice: 250000,
        },
        {
          productId: 44,
          productName: "Gym T-Shirt",
          sizeName: "L",
          flavorName: "-",
          quantity: 1,
          price: 270000,
          totalPrice: 270000,
        },
      ],
    },
  ];

  const [orders, setOrders] = useState(mockOrders);
  const [open, setOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // ---------------------------
  // Status Color
  // ---------------------------
  const statusColors = {
    PENDING: "orange",
    SHIPPING: "blue",
    COMPLETED: "green",
    CANCELLED: "red",
    PAID: "purple",
  };

  // ---------------------------
  // Handle status change
  // ---------------------------
  const handleStatusChange = (value) => {
    setSelectedOrder((prev) => ({ ...prev, status: value }));
    setOrders((prevOrders) =>
      prevOrders.map((o) =>
        o.orderId === selectedOrder.orderId ? { ...o, status: value } : o
      )
    );
  };

  // ---------------------------
  // Filtered Orders
  // ---------------------------
  const filteredOrders = orders.filter(
    (o) =>
      o.orderCode.toLowerCase().includes(filterText.toLowerCase()) ||
      o.customerName.toLowerCase().includes(filterText.toLowerCase())
  ).filter((o) => (filterStatus ? o.status === filterStatus : true));

  // ---------------------------
  // Columns
  // ---------------------------
  const columns = [
    {
      title: "Mã đơn",
      dataIndex: "orderCode",
      key: "orderCode",
      sorter: (a, b) => a.orderCode.localeCompare(b.orderCode),
    },
    {
      title: "Người đặt",
      dataIndex: "customerName",
      key: "customerName",
    },
    {
      title: "Số điện thoại",
      dataIndex: "customerPhone",
      key: "customerPhone",
    },
    {
      title: "Tổng tiền",
      dataIndex: "totalAmount",
      key: "totalAmount",
      render: (v) => v.toLocaleString() + "₫",
      sorter: (a, b) => a.totalAmount - b.totalAmount,
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (v) => <Tag color={statusColors[v] || "default"}>{v}</Tag>,
    },
    {
      title: "Ngày đặt",
      dataIndex: "createdAt",
      key: "createdAt",
    },
    {
      title: "Hành động",
      key: "action",
      fixed: "right",
      width: 80,
      align: "center",
      render: (_, record) => (
        <Tooltip title="Xem chi tiết">
          <Button
            type="text"
            icon={<EyeOutlined style={{ fontSize: 20, color: "#2563eb" }} />}
            onClick={() => {
              setSelectedOrder(record);
              setOpen(true);
            }}
          />
        </Tooltip>
      ),
    },
  ];

  return (
    <div className="order-management">
      <h2>Quản lý đơn hàng</h2>

      {/* Filter */}
      <div style={{ marginBottom: 16, display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <Input
          placeholder="Tìm mã đơn hoặc khách hàng"
          style={{ width: 240 }}
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
        />
        <Select
          placeholder="Chọn trạng thái"
          style={{ width: 180 }}
          value={filterStatus}
          onChange={(value) => setFilterStatus(value)}
          allowClear
        >
          {Object.keys(statusColors).map((s) => (
            <Option key={s} value={s}>
              {s}
            </Option>
          ))}
        </Select>
      </div>

      <Table
        dataSource={filteredOrders}
        columns={columns}
        rowKey="orderId"
        scroll={{ x: 1000 }}
        pagination={{ pageSize: 5 }}
      />

      {/* Drawer */}
      <Drawer
        title={`Chi tiết đơn hàng: ${selectedOrder?.orderCode}`}
        width={650}
        onClose={() => setOpen(false)}
        open={open}
      >
        {selectedOrder && (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Người đặt">
                {selectedOrder.customerName}
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                {selectedOrder.customerPhone}
              </Descriptions.Item>
              <Descriptions.Item label="Email">
                {selectedOrder.customerEmail}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ">
                {selectedOrder.shippingAddress}
              </Descriptions.Item>
              <Descriptions.Item label="Ghi chú">
                {selectedOrder.note || "Không có"}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Select
                  value={selectedOrder.status}
                  onChange={handleStatusChange}
                  style={{ width: 180 }}
                >
                  {Object.keys(statusColors).map((s) => (
                    <Option key={s} value={s}>
                      {s}
                    </Option>
                  ))}
                </Select>
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">
                {selectedOrder.totalAmount.toLocaleString()}₫
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <h3>Danh sách sản phẩm</h3>
            {selectedOrder.items.map((item, index) => (
              <div key={index} className="product-item">
                <p>
                  <strong>{item.productName}</strong>
                </p>
                <p>Size: {item.sizeName}</p>
                <p>Hương vị: {item.flavorName}</p>
                <p>
                  {item.quantity} × {item.price.toLocaleString()}₫
                </p>
                <p>
                  <strong>
                    Tổng: {item.totalPrice.toLocaleString()}₫
                  </strong>
                </p>
              </div>
            ))}
          </>
        )}
      </Drawer>
    </div>
  );
}
