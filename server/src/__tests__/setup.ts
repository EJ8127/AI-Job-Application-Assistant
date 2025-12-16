import { beforeAll, afterAll } from '@jest/globals';
import { prisma } from '../db';

beforeAll(async () => {
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});