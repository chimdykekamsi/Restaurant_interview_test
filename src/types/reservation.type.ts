import z from "zod"

export const getAvailabilityDto = z.object({
    restaurantId: z.string(),
    partySize: z.coerce.number(),
    startTime: z
        .string()
        .datetime({ message: 'Must be a valid ISO datetime' }),

    endTime: z
        .string()
        .datetime({ message: 'Must be a valid ISO datetime' }),

}).refine(
    (data) => new Date(data.startTime) < new Date(data.endTime),
    {
        message: 'start time must be before end time',
        path: ['endTime'],
    }
);

export const createReservationDto = z.object({
    tableId: z.uuid(),
    restaurantId: z.string(),
    customerName: z.string().min(2),
    phone: z.string().min(6),
    partySize: z.coerce.number().int().positive(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
}).refine(
    (data) => new Date(data.startTime) < new Date(data.endTime),
    {
        message: 'Start time must be before End time',
        path: ['endTime'],
    }
);;



export type AvailabilityInput = z.infer<typeof getAvailabilityDto>
export type CreateReservationInput = z.infer<typeof createReservationDto>