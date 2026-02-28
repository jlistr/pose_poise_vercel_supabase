
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const profileId = searchParams.get('profileId');

  if (!profileId) {
    return NextResponse.json({ error: 'Profile ID is required' }, { status: 400 });
  }

  // 1. Check for API Key
  const apiKey = process.env.LATE_API_KEY;

  // 2. Mock Logic if Key is Missing (Safe Fallback for Dev)
  if (!apiKey) {
      console.warn("LATE_API_KEY not found, returning mock social data");
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      return NextResponse.json({
          success: true,
          platform: profileId.startsWith('insta') ? 'instagram' : 'tiktok',
          username: profileId.startsWith('insta') ? '@jbananadancer' : '@janadance',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=64&h=64',
          stats: {
              followers: Math.floor(Math.random() * 50000) + 1000,
              following: Math.floor(Math.random() * 500) + 50
          }
      });
  }

  // 3. Real API Call
  try {
    // Determine platform or endpoint based on ID or request? 
    // The original cloud function hit `https://api.getlate.dev/profiles/${profileId}`
    // We stick to that contract.
    
    const response = await fetch(`https://api.getlate.dev/profiles/${profileId}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      }
    });
    
    // Parse JSON safely
    const data = await response.json();

    if (!response.ok) {
        console.error("External Social API Error", data);
        return NextResponse.json({ error: data.message || 'Failed to fetch social profile' }, { status: response.status });
    }

    // Transform to our app's format
    return NextResponse.json({
      success: true,
      platform: data.platform, // e.g., 'instagram', 'tiktok'
      username: data.username,
      avatarUrl: data.profile_picture_url,
      stats: {
        followers: data.followers_count,
        following: data.following_count
      }
    });

  } catch (error) {
    console.error('Social Profile Fetch Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
