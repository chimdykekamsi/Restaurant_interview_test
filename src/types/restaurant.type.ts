import z from "zod";

export const createRestaurantDto = z.object({
    name: z
        .string()
        .min(2, 'Restaurant name must be at least 2 characters')
        .max(100),

    openingTime: z
        .string()
        .datetime({ message: 'openingTime must be a valid ISO datetime' }),

    closingTime: z
        .string()
        .datetime({ message: 'closingTime must be a valid ISO datetime' }),
}).refine(
    (data) => new Date(data.openingTime) < new Date(data.closingTime),
    {
        message: 'Opening time must be before closing time',
        path: ['closingTime'],
    }
);

export type createRestaurantInput = z.infer<typeof createRestaurantDto>