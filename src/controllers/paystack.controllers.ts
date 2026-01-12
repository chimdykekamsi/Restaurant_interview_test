import { prisma } from "@/configs/prisma";
import { Request, Response } from "express";


export const paystackWebhookHandler = async (req: Request, res: Response) => {
    const { reference } = req.body;

    await prisma.$transaction(async (tx) => {
        const txRecord = await tx.transactions.findUnique({
            where: { reference },
        });

        if (!txRecord) return;

        await tx.transactions.update({
            where: { reference },
            data: { status: 'COMPLETED' },
        });

        await tx.reservation.update({
            where: { id: txRecord.payableItemId },
            data: { status: 'CONFIRMED' },
        });

        await tx.outbox.create({
            data: {
                eventType: 'PAYMENT_CONFIRMED',
                payload: { reference },
            },
        });
    });

    return res.sendStatus(200);
};
