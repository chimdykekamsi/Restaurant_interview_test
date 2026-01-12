import { prisma } from '@/configs/prisma';

export const createRestaurantWithTable = async () => {
    const restaurant = await prisma.restaurant.create({
        data: {
            name: 'Test Restaurant',
            openingTime: new Date('2026-01-01T10:00:00Z'),
            closingTime: new Date('2026-01-01T22:00:00Z'),
        },
    });

    const table = await prisma.table.create({
        data: {
            tableNumber: 1,
            capacity: 4,
            restaurantId: restaurant.id,
        },
    });

    return { restaurant, table };
};
