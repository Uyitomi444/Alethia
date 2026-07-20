import "dotenv/config";
import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();
console.log("Success!");
