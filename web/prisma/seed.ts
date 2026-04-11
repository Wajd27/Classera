/**
 * Prisma seed — optional programmatic demo data.
 *
 * Primary mock data lives in SQL (run after migrations):
 *   database/seeds/sample_data.sql
 *   database/seeds/mock_data_expanded.sql
 *
 * This script adds a small "Demo College" tenant if the DB is empty:
 * one manager, one teacher profile (required for creating courses in the UI),
 * so `npx prisma db seed` works without psql.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { logger, serializeError } from "../lib/logger";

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

    const managerHash = await bcrypt.hash("DemoManager@123", 10);
    const teacherHash = await bcrypt.hash("DemoTeacher@123", 10);

    const institute = await prisma.institutes.create({
        data: {
            name: "Demo College",
            slug: "demo-college",
            is_active: true,
        },
    });

    const manager = await prisma.users.create({
        data: {
            email: "demo.manager@classera.local",
            password_hash: managerHash,
            full_name: "Demo Manager",
            user_type: "institute_manager",
            is_active: true,
        },
    });

    await prisma.institute_managers.create({
        data: {
            user_id: manager.id,
            institute_id: institute.id,
            is_primary: true,
            is_active: true,
        },
    });

    const teacherUser = await prisma.users.create({
        data: {
            email: "demo.teacher@classera.local",
            password_hash: teacherHash,
            full_name: "Demo Teacher",
            user_type: "teacher",
            is_active: true,
        },
    });

    await prisma.teachers.create({
        data: {
            user_id: teacherUser.id,
            institute_id: institute.id,
            specialization: "General studies",
            hire_date: new Date("2024-01-01"),
            employment_status: "active",
            is_active: true,
        },
    });

    console.log("Created demo institute:", institute.name);
    console.log("Manager login:", manager.email, "/ DemoManager@123");
    console.log("Teacher login:", teacherUser.email, "/ DemoTeacher@123");
}

main()
    .catch((e) => {
        logger.error("seed_failed", serializeError(e));
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
