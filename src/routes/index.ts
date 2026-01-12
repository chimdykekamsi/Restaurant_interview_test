import { Router } from "express";
import restaurantRoutes from "./restaurant.route";
import tableRoutes from "./table.route";
import { paystackWebhookHandler } from "../controllers/paystack.controllers";

const appRoutes = Router();

appRoutes.use("/restaurants", restaurantRoutes)
appRoutes.use("/tables", tableRoutes)
appRoutes.use("/webhooks/paystack", paystackWebhookHandler)

export default appRoutes;