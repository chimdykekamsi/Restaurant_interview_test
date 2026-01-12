import { prisma } from "@/configs/prisma";
import { redis } from "@/configs/redis";
import { cancelReservation, createTableService, getAvailableTables, reserveTable, updateTable } from "@/services/table.service";
import { createReservationDto, getAvailabilityDto } from "@/types/reservation.type";
import { createTableDto, updateTableDto, UpdateTableInput } from "@/types/table.type";
import { APIError } from "@/utils/APIError";
import { APIResponse } from "@/utils/APIResponse";
import { Request, Response } from "express";

export const createTableHandler = async (req: Request, res: Response) => {

    const payload = createTableDto.parse({
        ...req.body,
        restaurantId: req.headers["x-restaurant-id"]
    });

    const restaurantExist = await prisma.restaurant.findUnique({
        where: { id: payload.restaurantId }
    })

    if (!restaurantExist) throw APIError.BadRequest("Invalid RestaurantId")

    const newTable = await createTableService(payload)

    if (!newTable) throw APIError.Internal("failed to create new table");

    return APIResponse.success(res, "Table created", { table: newTable })
}

export const getAvailableTableHandler = async (req: Request, res: Response) => {
    const options = getAvailabilityDto.parse(req.query);


    const cacheKey = `availability:${options.restaurantId}:${options.partySize}:${options.startTime}`;

    const cached = await redis.get(cacheKey);
    if (cached) return APIResponse.success(res, "fetched aavailableTables", { availableTables: JSON.parse(cached) })

    const availableTables = await getAvailableTables(options);

    await redis.set(cacheKey, JSON.stringify(availableTables), 'EX', 60);


    return APIResponse.success(res, "fetched aavailableTables", { availableTables })
}

export const reserveTableHandler = async (req: Request, res: Response) => {
    const payload = createReservationDto.parse({
        ...req.body,
        restaurantId: req.headers["x-restaurant-id"]
    });
    const restaurantExist = await prisma.restaurant.findUnique({
        where: { id: payload.restaurantId }
    })

    if (!restaurantExist) throw APIError.BadRequest("Invalid RestaurantId")

    const result = await reserveTable(payload);

    if (!result) throw APIError.Internal("Failed to reserve table");

    if (result.status === "WAITLISTED") return APIResponse.success(res, "This table has been booked, you have been waitlisted", { status: result.status })

    return APIResponse.success(res, "reservation successful", { reservation: result.reservation, paymentUrl: result.payment?.paymentUrl, status: result.status })
}

export const cancelTableHandler = async (req: Request, res: Response) => {
    const { reservationId } = req.params;
    if (!reservationId) throw APIError.BadRequest("Reservation Id is required");

    await cancelReservation((reservationId as string));

    return APIResponse.success(res, "Reservation has been canceled starting refunds if youve paid already")
}