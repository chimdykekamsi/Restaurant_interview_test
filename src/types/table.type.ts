import z from "zod";

export const createTableDto = z.object({
    tableNumber: z.coerce.number("Not a Number"),
    capacity: z.coerce.number("Not a Number"),
    restaurantId: z.uuid("Invalid restaurant Id, provide a valid `x-restaurant-id` header")
});

export const updateTableDto = z.object({
    tableNumber: z.number().optional(),
    capacity: z.number().optional(),
});

export type UpdateTableInput = z.infer<typeof updateTableDto>
export type CreateTableInput = z.infer<typeof createTableDto>