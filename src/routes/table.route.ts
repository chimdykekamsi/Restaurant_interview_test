import { createTableHandler, getAvailableTableHandler, reserveTableHandler } from "@/controllers/table.controllers";
import { Router } from "express";

const tableRoutes = Router();

tableRoutes.post("/create", createTableHandler)
tableRoutes.get("/availablility", getAvailableTableHandler)
tableRoutes.post("/reserve", reserveTableHandler)

export default tableRoutes;