import { spawn } from 'child_process';

const BASE_URL = process.env.TEST_API_BASE_URL ?? 'http://localhost:3001';
let authToken = '';

async function runCommand(command: string, args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, { shell: true });
        let output = '';
        let error = '';

        child.stdout.on('data', (data) => {
            output += data.toString();
        });

        child.stderr.on('data', (data) => {
            error += data.toString();
        });

        child.on('close', (code) => {
            if (code === 0) {
                resolve(output.trim());
            } else {
                reject(new Error(`Command failed with code ${code}: ${error}`));
            }
        });
    });
}

async function fetchApi(endpoint: string, method: string = 'GET', body?: any) {
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };

    console.log(`\n--- ${method} ${endpoint} ---`);
    try {
        const res = await fetch(`${BASE_URL}${endpoint}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
        });

        const data = await res.json();
        console.log(`Status: ${res.status}`);

        if (!res.ok) {
            console.error('Request failed:', data);
        }
        return { status: res.status, data, headers: res.headers };
    } catch (error: any) {
        if (error.cause?.code === 'ECONNREFUSED' || error.code === 'ECONNREFUSED') {
            console.error(`\n❌ Could not connect to server at ${BASE_URL}`);
            console.error('👉 Please make sure the Next.js server is running!');
            console.error('   Run "npm run dev" in a separate terminal.\n');
            process.exit(1);
        }
        console.error(`Fetch error:`, error);
        return null;
    }
}

async function main() {
    console.log('🚀 Starting API Tests...');

    // 1. Test Health
    await fetchApi('/api/health');

    // 2. Test DB Connection
    await fetchApi('/api/test-db');

    // 3. Test Registration (Create a random user)
    const randomId = Math.floor(Math.random() * 10000);
    const email = `test${randomId}@example.com`;
    const password = 'password123';

    console.log(`\n📝 Registering user: ${email}`);
    const regRes = await fetchApi('/api/auth/register', 'POST', {
        email,
        password,
        full_name: 'Test User',
        user_type: 'student'
    });

    if (regRes?.status === 201) {
        console.log('✅ Registration successful');
    } else {
        console.log('❌ Registration failed');
    }

    console.log('\n🔒 Testing Protected Route (should be 401 Unauthorized)');
    const profileRes = await fetchApi('/api/user/profile');
    if (profileRes?.status === 401) {
        console.log('✅ Correctly blocked unauthorized access');
    } else {
        console.log('❌ Unexpected status for protected route:', profileRes?.status);
    }

    console.log('\n✨ Tests Completed');
}

main().catch(console.error);
