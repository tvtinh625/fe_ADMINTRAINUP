import axiosClient from "../config/axios/axiosClient";

const orderService = {
  getAllOrders: async () => {
    const res = await axiosClient.get("/orders");
    return res.data?.data || [];
  },

  updateStatusOrder :async (data) => {
      const res = await axiosClient.patch("/orders/status",data);
      return res.data?.data;
  }
};

export default orderService;
