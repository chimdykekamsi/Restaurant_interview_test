import dotenv from 'dotenv';
import { prisma } from './prisma';
import { Outbox, OutboxEventType } from '@/generated/prisma/client';
import { winstonLogger } from '@/utils/logger';
dotenv.config();

const processOutbox = async () => {
    const entries = await prisma.$queryRawUnsafe<Outbox[]>(`
        UPDATE "Outbox"
        SET 
            "claimedAt" = now(),
            "status" = 'PROCESSING'
        WHERE "id" IN (
            SELECT "id"
            FROM "Outbox"
            WHERE 
            "claimedAt" IS NULL
            AND "processedAt" IS NULL
            ORDER BY "createdAt"
            LIMIT 100
            FOR UPDATE SKIP LOCKED
        )
        RETURNING *;
        `);


    if (entries.length === 0) return [];

    for (const entry of entries) {
        try {
            switch (entry.eventType) {
                case OutboxEventType.RESTAURANT_CREATE:
                    winstonLogger.info('Side effects for restaurant creation completed');
                    break;
                case OutboxEventType.RESERVATION_CANCELLED:
                    // if payment was made call paystack to refund
                    winstonLogger.info(
                        `Table freed, notifying waitlist ${entry.payload}`
                    );
                    break;
                case OutboxEventType.PAYMENT_CONFIRMED:
                    winstonLogger.info(
                        `Confirmed Payment ${entry.payload}`
                    );// I will check what the payment was confirmed for and send email to the customer
                    break;

            }

            await prisma.outbox.update({
                where: { id: entry.id },
                data: {
                    processedAt: new Date(),
                    status: 'COMPLETED',
                },
            });

        } catch (err) {
            await prisma.outbox.update({
                where: { id: entry.id },
                data: {
                    retryCount: { increment: 1 },
                    claimedAt: null,
                    status: 'RETRYING',
                },
            });

            winstonLogger.error(`Failed outbox ${entry.id}`, err);
        }
    }

}

setInterval(() => {
    processOutbox().catch(winstonLogger.error);
}, 5000);