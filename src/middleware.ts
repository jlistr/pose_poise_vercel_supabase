import { NextRequest, NextResponse } from 'next/server';

export const config = {
  matcher: [
    /*
     * Match all paths except for:
     * 1. /api routes
     * 2. /_next (Next.js internals)
     * 3. /_static (inside /public)
     * 4. all root files inside /public (e.g. /favicon.ico)
     */
    "/((?!api/|_next/|_static/|[\\w-]+\\.\\w+).*)",
  ],
};

export default async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get("host") || "";
  console.log(`[Middleware Check] Accessing: ${url.pathname}, Host: ${hostname}, Dev: ${process.env.NODE_ENV}`);
  
  // Allow localhost for dev
  const currentHost =
    process.env.NODE_ENV === "production" && process.env.VERCEL === "1"
      ? hostname.replace(`.yourdomain.com`, "") // TODO: Set this when deploying
      : hostname.replace(`.localhost:3000`, ""); // Dev

  // If there's a subdomain (and it's not the main domain/localhost itself)
  // For dev: if hostname is "foo.localhost:3000", currentHost is "foo".
  // If hostname is "localhost:3000", currentHost is "localhost:3000".
  // Let's refine the logic to detect subdomain.
  
  const isDev = process.env.NODE_ENV === "development";
  const mainDomain = isDev ? "localhost:3000" : "poseandpoise.studio"; // Fallback/Goal

  // If visiting the root domain, let it pass to normal routing
  if (hostname === mainDomain || hostname === 'localhost:3000') {
      return NextResponse.next();
  }

  // Define the root domain for the app
  const rootDomain = isDev ? 'localhost:3000' : 'poseandpoise.studio'; 
  
  // Clean hostname (remove port if strictly checking domain parts, but localhost needs port usually)
  // For matching logic, let's keep it simple.

  let subdomain = null;

  // Check if the current hostname is a Subdomain of our Root Domain
  // e.g. "jbananadancer.localhost:3000" ends with "localhost:3000"
  // e.g. "jbananadancer.poseandpoise.studio" ends with "poseandpoise.studio"
  
  if (hostname.endsWith(rootDomain) && hostname !== rootDomain) {
      // It IS a subdomain of our app
      // Remove the root domain and the dot
      subdomain = hostname.replace(`.${rootDomain}`, "");
  } 
  // If it doesn't end with rootDomain, it's a Custom Domain (or a completely different host)
  // e.g. "mark-test.me:3000" -> Subdomain remains null.
  
  // Fallback for Vercel Preview URLs if needed (optional)
  if (hostname.includes('vercel.app')) {
      // Treat vercel.app previews as no-subdomain or handle differently
      // For now, let's assume no subdomain for previews to show landing or login
  }

  // If it's a subdomain, rewrite to public_preview
  if (subdomain && subdomain !== 'www' && subdomain !== 'localhost') {
      const newUrl = req.nextUrl.clone();
      newUrl.pathname = `/public_preview`;
      newUrl.searchParams.set("username", subdomain);
      
      console.log(`[Middleware] Rewriting ${hostname} to /public_preview?username=${subdomain}`);
      return NextResponse.rewrite(newUrl);
  }
  
  // Custom Domain Logic (if NOT hitting localhost/mainDomain directly and NO Subdomain logic caught it)
  // This covers cases where user sets a CNAME for their entire domain to our app
  if (!subdomain && hostname !== mainDomain && hostname !== 'localhost:3000' && !hostname.includes('vercel.app')) { // Skip vercel preview URLs if needed
       const newUrl = req.nextUrl.clone();
       newUrl.pathname = `/public_preview`;
       
       // Use the full hostname as the custom domain identifier (STRIP PORT)
       const domainWithoutPort = hostname.split(':')[0];
       newUrl.searchParams.set("domain", domainWithoutPort);
       
       console.log(`[Middleware] Rewriting Custom Domain ${hostname} to /public_preview?domain=${domainWithoutPort}`);
       
       // Pass as header as well for robustness
       const requestHeaders = new Headers(req.headers);
       requestHeaders.set('x-custom-domain', domainWithoutPort);

       return NextResponse.rewrite(newUrl, {
           request: {
               headers: requestHeaders,
           },
       });
  }

  return NextResponse.next();
}
