// UserManagement.jsx
import React, { useState, useMemo } from "react";
import { Search, Edit, Trash2, Eye, User } from "lucide-react";
import "../../styles/pages/home/UserManagement.scss";

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const itemsPerPage = 5;

  // Dữ liệu user giả lập
  const usersData = [
    { id: 1, name: "Nguyen Van A", email: "a@gmail.com", role: "admin", active: true },
    { id: 2, name: "Tran Thi B", email: "b@gmail.com", role: "user", active: true },
    { id: 3, name: "Le Van C", email: "c@gmail.com", role: "user", active: false },
    { id: 4, name: "Pham Thi D", email: "d@gmail.com", role: "admin", active: true },
    { id: 5, name: "Hoang Van E", email: "e@gmail.com", role: "user", active: true },
    { id: 6, name: "Nguyen Thi F", email: "f@gmail.com", role: "user", active: false },
    { id: 7, name: "Tran Van G", email: "g@gmail.com", role: "user", active: true },
  ];

  const [users, setUsers] = useState(usersData);

  const roles = ["all", ...new Set(users.map((u) => u.role))];

  // Lọc và sort
  const filteredUsers = useMemo(() => {
    let filtered = users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRole = selectedRole === "all" || user.role === selectedRole;
      return matchesSearch && matchesRole;
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [users, searchTerm, selectedRole, sortConfig]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const handleDelete = (id) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa người dùng này?")) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    }
  };

  return (
    <div className="user-management">
      <div className="user-management__container">
        {/* Header */}
        <div className="user-management__header">
          <h1 className="user-management__title">
            <User size={32} /> Quản lý người dùng
          </h1>
          <p className="user-management__subtitle">
            Quản lý {filteredUsers.length} người dùng
          </p>
        </div>

        {/* Filters */}
        <div className="user-management__filters">
          <div className="search-box">
            <Search size={20} />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên hoặc email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {role === "all" ? "Tất cả vai trò" : role}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <table className="user-table">
          <thead>
            <tr>
              <th onClick={() => handleSort("name")}>Tên</th>
              <th onClick={() => handleSort("email")}>Email</th>
              <th onClick={() => handleSort("role")}>Vai trò</th>
              <th>Trạng thái</th>
              <th>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.map((user) => (
              <tr key={user.id}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.active ? "Hoạt động" : "Ngưng hoạt động"}</td>
                <td>
                  <button>
                    <Eye size={16} />
                  </button>
                  <button>
                    <Edit size={16} />
                  </button>
                  <button onClick={() => handleDelete(user.id)}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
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
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Sau
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
