import axiosClient from "../config/axios/axiosClient";

const orderService = {
  getAllOrders: async () => {
    const res = await axiosClient.get("/orders");
    return res.data?.data || [];
  },
};

export default orderService;
