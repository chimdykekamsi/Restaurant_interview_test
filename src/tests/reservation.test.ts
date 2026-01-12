import request from 'supertest';
import { createRestaurantWithTable } from './helpers';
import app from '@/app';
import { prisma } from '@/configs/prisma';

describe('Reservation overlap prevention', () => {
    it('should prevent overlapping reservations for the same table', async () => {
        const { restaurant, table } = await createRestaurantWithTable();

        // First reservation
        await request(app)
            .post('/api/tables/reserve')
            .set('x-restaurant-id', restaurant.id)
            .send({
                tableId: table.id,
                customerName: 'John',
                phone: '123456',
                partySize: 4,
                startTime: '2026-01-01T18:00:00Z',
                endTime: '2026-01-01T20:00:00Z',
            })
            .expect(200);

        // Overlapping reservation
        const res = await request(app)
            .post('/api/tables/reserve')
            .set('x-restaurant-id', restaurant.id)
            .send({
                tableId: table.id,
                customerName: 'Jane',
                phone: '999999',
                partySize: 2,
                startTime: '2026-01-01T19:00:00Z',
                endTime: '2026-01-01T21:00:00Z',
            });

        expect(res.body.data.status).toBe('WAITLISTED');
    });
});


describe('Capacity validation', () => {
    it('should reject reservation when party size exceeds table capacity', async () => {
        const { restaurant, table } = await createRestaurantWithTable();

        const res = await request(app)
            .post('/api/tables/reserve')
            .set('x-restaurant-id', restaurant.id)
            .send({
                tableId: table.id,
                customerName: 'Big Group',
                phone: '111111',
                partySize: 6,
                startTime: '2026-01-01T12:00:00Z',
                endTime: '2026-01-01T14:00:00Z',
            });

        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/capacity/i);
    });
});


describe('Operating hours enforcement', () => {
    it('should reject reservation outside restaurant operating hours', async () => {
        const { restaurant, table } = await createRestaurantWithTable();

        const res = await request(app)
            .post('/api/tables/reserve')
            .set('x-restaurant-id', restaurant.id)
            .send({
                tableId: table.id,
                customerName: 'Late Guest',
                phone: '222222',
                partySize: 2,
                startTime: '2026-01-01T23:00:00Z',
                endTime: '2026-01-02T01:00:00Z',
            });

        expect(res.status).toBe(409);
        expect(res.body.message).toMatch(/operating hours/i);
    });
});

describe('Successful reservation flow', () => {
    it('should create a reservation and a pending transaction', async () => {
        const { restaurant, table } = await createRestaurantWithTable();

        const res = await request(app)
            .post('/api/tables/reserve')
            .set('x-restaurant-id', restaurant.id)
            .send({
                tableId: table.id,
                customerName: 'Happy Guest',
                phone: '333333',
                partySize: 2,
                startTime: '2026-01-01T15:00:00Z',
                endTime: '2026-01-01T17:00:00Z',
            })
            .expect(200);

        expect(res.body.data.status).toBe('RESERVED');

        const tx = await prisma.transactions.findFirst({
            where: { payableItemId: res.body.data.reservation.id },
        });

        expect(tx).toBeTruthy();
        expect(tx?.status).toBe('PENDING');
    });
});
