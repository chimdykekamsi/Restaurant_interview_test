import { createRestaurantHandler } from "@/controllers/restaurant.controllers";
import { Router } from "express";

const restaurantRoutes = Router();

restaurantRoutes.post("/create", createRestaurantHandler); // ignored authentication to focus strictly on the test requirements

export default restaurantRoutes;