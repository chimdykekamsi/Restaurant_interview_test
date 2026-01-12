import { createRestaurantService } from "@/services/restaurant.service";
import { getAvailableTables } from "@/services/table.service";
import { getAvailabilityDto } from "@/types/reservation.type";
import { createRestaurantDto } from "@/types/restaurant.type";
import { APIError } from "@/utils/APIError";
import { APIResponse } from "@/utils/APIResponse";
import { Request, Response } from "express";

export const createRestaurantHandler = async (req: Request, res: Response) => {
    const data = createRestaurantDto.parse(req.body);

    const newRestaurant = await createRestaurantService(data);

    if (!newRestaurant) throw APIError.Internal("Failed to create restaurant");

    return APIResponse.success(res, "restaurant created with success", { restaurant: newRestaurant })
}