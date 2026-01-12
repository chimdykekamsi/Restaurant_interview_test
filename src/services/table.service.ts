import { prisma } from "@/configs/prisma";
import { PayableItems, TransactionStatus } from "@/generated/prisma/enums";
import { AvailabilityInput, CreateReservationInput } from "@/types/reservation.type";
import { CreateTableInput } from "@/types/table.type";
import { APIError } from "@/utils/APIError";
import { generatePaystackRef } from "@/utils/helpers";

export const getAvailableTables = async (data: AvailabilityInput) => {
    return prisma.table.findMany({
        where: {
            restaurantId: data.restaurantId,
            capacity: {
                gte: data.partySize,
            },
            reservations: {
                none: {
                    status: {
                        not: 'CANCELLED',
                    },
                    AND: [
                        {
                            startTime: {
                                lt: data.endTime,
                            },
                        },
                        {
                            endTime: {
                                gt: data.startTime,
                            },
                        },
                    ],
                },
            },
        },
        orderBy: {
            capacity: 'asc',
        },
    });
}

export const createTableService = async (data: CreateTableInput) => {
    return prisma.table.create({
        data: {
            capacity: data.capacity,
            tableNumber: data.tableNumber,
            restaurantId: data.restaurantId
        }
    })

    // No side effects implemented for table creating
}

export const reserveTable = async (data: CreateReservationInput) => {
    return prisma.$transaction(async (tx) => {

        const startTime = new Date(data.startTime);
        const endTime = new Date(data.endTime);

        // 1️⃣ Restaurant & operating hours
        const restaurant = await tx.restaurant.findUnique({
            where: { id: data.restaurantId },
        });

        if (!restaurant) {
            throw APIError.NotFound('Restaurant not found');
        }

        if (startTime < restaurant.openingTime || endTime > restaurant.closingTime) {
            throw APIError.Conflict('Outside operating hours');
        }

        // 2️⃣ Fetch table (must exist)
        const table = await tx.table.findUnique({
            where: { id: data.tableId },
        });

        if (!table || table.restaurantId !== data.restaurantId) {
            throw APIError.NotFound('Table not found in restaurant');
        }

        // 3️⃣ Capacity check
        if (data.partySize > table.capacity) {
            throw APIError.Conflict('Party size exceeds table capacity');
        }

        // 4️⃣ Overlap check
        const conflictingReservation = await tx.reservation.findFirst({
            where: {
                tableId: table.id,
                status: { not: 'CANCELLED' },
                AND: [
                    { startTime: { lt: endTime } },
                    { endTime: { gt: startTime } },
                ],
            },
        });

        // 5️⃣ If overlap → waitlist
        if (conflictingReservation) {
            const waitlist = await tx.waitList.create({
                data: {
                    tableId: table.id,
                    restaurantId: data.restaurantId,
                    customerName: data.customerName,
                    phone: data.phone,
                    partySize: data.partySize,
                    startTime,
                    endTime,
                },
            });

            await tx.outbox.create({
                data: {
                    eventType: 'WAITLIST_CREATED',
                    payload: { waitlist: waitlist },
                },
            });

            return { status: 'WAITLISTED' };
        }

        // 6️⃣ Create reservation
        const reservation = await tx.reservation.create({
            data: {
                customerName: data.customerName,
                phone: data.phone,
                partySize: data.partySize,
                startTime,
                endTime,
                tableId: table.id,
                restaurantId: data.restaurantId,
                status: 'PENDING',
            },
        });

        // 7️⃣ Dummy payment reference
        const payment = generatePaystackRef();

        await tx.transactions.create({
            data: {
                amount: 500000,
                payableItem: PayableItems.RESERVATION,
                payableItemId: reservation.id,
                reference: payment.reference,
                restaurantId: data.restaurantId,
            },
        });

        // 8️⃣ Outbox
        await tx.outbox.create({
            data: {
                eventType: 'RESERVATION_CREATED',
                payload: { reservationId: reservation.id },
            },
        });

        return { reservation, payment, status: 'RESERVED' };
    });
};

export const updateTable = async (
    tableId: string,
    data: { capacity?: number; tableNumber?: number }
) => {
    return prisma.$transaction(async (tx) => {
        const hasFutureReservation = await tx.reservation.findFirst({
            where: {
                tableId,
                startTime: { gt: new Date() },
                status: { not: 'CANCELLED' },
            },
        });

        if (hasFutureReservation) {
            throw APIError.Conflict(
                'Cannot update table with active or upcoming reservations'
            );
        }

        return tx.table.update({
            where: { id: tableId },
            data,
        });
    });
};

export const cancelReservation = async (reservationId: string) => {
    return prisma.$transaction(async (tx) => {
        const reservation = await tx.reservation.findUnique({
            where: { id: reservationId },
        });

        if (!reservation) {
            throw APIError.NotFound('Reservation not found');
        }

        if (reservation.status === 'CANCELLED') {
            throw APIError.Conflict('Reservation already cancelled');
        }

        // 1️⃣ cancel reservation
        await tx.reservation.update({
            where: { id: reservationId },
            data: { status: 'CANCELLED' },
        });

        // 3️⃣ outbox
        await tx.outbox.create({
            data: {
                eventType: 'RESERVATION_CANCELLED',
                payload: {
                    reservation,
                    paymentRecieved: reservation.status === "CONFIRMED",
                    tableId: reservation.tableId,
                    startTime: reservation.startTime,
                    endTime: reservation.endTime,
                },
            },
        });

        return { status: 'CANCELLED' };
    });
};
