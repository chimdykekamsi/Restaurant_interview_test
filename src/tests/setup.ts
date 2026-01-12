import { prisma } from '@/configs/prisma';

beforeAll(async () => {
    await prisma.$connect();
});

afterEach(async () => {
    // clean DB between tests
    await prisma.outbox.deleteMany();
    await prisma.waitList.deleteMany();
    await prisma.transactions.deleteMany();
    await prisma.reservation.deleteMany();
    await prisma.table.deleteMany();
    await prisma.restaurant.deleteMany();
});

afterAll(async () => {
    await prisma.$disconnect();
});