import { prisma } from "@/configs/prisma";
import { OutboxEventType } from "@/generated/prisma/enums";
import { createRestaurantInput } from "@/types/restaurant.type";

export const createRestaurantService = async (data: createRestaurantInput) => {
    return prisma.$transaction(async (tx) => {
        const restaurant = await tx.restaurant.create({
            data: {
                name: data.name,
                openingTime: new Date(data.openingTime),
                closingTime: new Date(data.closingTime),
            },
            select: {
                id: true,
                name: true,
                openingTime: true,
                closingTime: true,
                createdAt: true,
                tables: true,
                reservations: true,
                waitLists: true,
            }
        });

        await tx.outbox.create({
            data: {
                eventType: OutboxEventType.RESTAURANT_CREATE,
                payload: { restaurant }
            }
        });

        return restaurant
    })
}

export const findRestaurantByName = async (name: string) => {
    return prisma.restaurant.findFirst({
        where: {
            name
        }
    })
}