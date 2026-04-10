/**
 * Prisma seed — optional programmatic demo data.
 *
 * Primary mock data lives in SQL (run after migrations):
 *   database/seeds/sample_data.sql
 *   database/seeds/mock_data_expanded.sql
 *
 * This script adds a small "Demo College" tenant if the DB is empty,
 * so `npx prisma db seed` works without psql.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    const existing = await prisma.institutes.count();
    if (existing > 0) {
        console.log(
            "Institutes already exist — skipping programmatic seed.\n" +
                "Load SQL fixtures: database/seeds/sample_data.sql then mock_data_expanded.sql"
        );
        return;
    }

    const passwordHash = await bcrypt.hash("DemoManager@123", 10);

    const institute = await prisma.institutes.create({
        data: {
            name: "Demo College",
            slug: "demo-college",
            is_active: true,
        },
    });

    const user = await prisma.users.create({
        data: {
            email: "demo.manager@classera.local",
            password_hash: passwordHash,
            full_name: "Demo Manager",
            user_type: "institute_manager",
            is_active: true,
        },
    });

    await prisma.institute_managers.create({
        data: {
            user_id: user.id,
            institute_id: institute.id,
            is_primary: true,
            is_active: true,
        },
    });

    console.log("Created demo institute:", institute.name);
    console.log("Login:", user.email, "/ DemoManager@123");
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
