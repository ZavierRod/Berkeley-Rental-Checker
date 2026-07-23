import { checkDatabaseConnection, prisma } from "./index.js";

try {
  await checkDatabaseConnection();
  console.log("Database connection healthy.");
} finally {
  await prisma.$disconnect();
}
