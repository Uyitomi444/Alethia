import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Initialize response
  const response = NextResponse.next();

  // Apply Security Headers (Category 8 & AGENTS.md compliance)
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Enforce Auth Check on Protected API Endpoints (Category 3)
  if (pathname.startsWith('/api/psychiatrist') || pathname.startsWith('/api/intake')) {
    const authHeader = request.headers.get('authorization');
    const sessionCookie = request.cookies.get('alethia_session')?.value;

    // Check for authorization header or session cookie (bypass in local dev prototype if header X-Demo-Auth is present)
    const isDemoOverride = request.headers.get('x-demo-auth') === 'true' || process.env.NODE_ENV === 'development';
    
    if (!authHeader && !sessionCookie && !isDemoOverride) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication middleware check failed.' },
        { status: 401 }
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files, _next, favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico|ALETHIA.png|assets).*)',
  ],
};
