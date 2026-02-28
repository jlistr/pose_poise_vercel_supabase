
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { domain, expectedPrice } = await req.json();

        console.log(`[MOCK] Processing purchase for ${domain} at ${expectedPrice}`);

        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Return successful mocked response structure similar to Vercel's API
        return NextResponse.json({
            success: true,
            domain: {
                name: domain,
                serviceType: 'external',
                nsVerifiedAt: null,
                txtVerifiedAt: null,
                cdnEnabled: true,
                createdAt: Date.now(),
                expiresAt: Date.now() + 31536000000, // +1 year
                boughtAt: Date.now(),
            }
        });
    } catch (e) {
        return NextResponse.json({ error: "Purchase Failed" }, { status: 500 });
    }
}
