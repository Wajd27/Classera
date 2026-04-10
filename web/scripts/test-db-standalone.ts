import { PrismaClient } from '@prisma/client';

async function testConnection(url: string, label: string) {
    console.log(`\nTesting ${label}: ${url}`);
    const prisma = new PrismaClient({
        datasources: {
            db: {
                url: url,
            },
        },
    });

    try {
        await prisma.$connect();
        const count = await prisma.users.count();
        console.log(`✅ Success! Connected and found ${count} users.`);
        await prisma.$disconnect();
        return true;
    } catch (error: any) {
        console.log(`❌ Failed: ${error.message.split('\n').pop()}`); // Print last line of error
        await prisma.$disconnect();
        return false;
    }
}

async function main() {
    console.log('🔍 Diagnosing Database Connection...');

    // Test 1: URL Encoded
    const encodedUrl = "postgresql://postgres:Admin%40123@localhost:5432/classera";
    const success1 = await testConnection(encodedUrl, "URL Encoded Password (Admin%40123)");

    // Test 2: Raw
    const rawUrl = "postgresql://postgres:Admin@123@localhost:5432/classera";
    const success2 = await testConnection(rawUrl, "Raw Password (Admin@123)");

    if (success1) {
        console.log('\n🎉 CONCLUSION: Use the URL Encoded version.');
    } else if (success2) {
        console.log('\n🎉 CONCLUSION: Use the Raw version.');
    } else {
        console.log('\n⚠️ BOTH FAILED. Please check if the password is correct or if the database server is running.');
    }
}

main();
