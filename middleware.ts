import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'fiyma_session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect admin API routes
  if (pathname.startsWith('/api/admin')) {
    const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const userRole = request.cookies.get('fiyma_role')?.value;

    if (!sessionToken) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin credentials required.' },
        { status: 401 }
      );
    }

    if (userRole === 'CUSTOMER') {
      return NextResponse.json(
        { error: 'Forbidden. Customer accounts are not permitted to access administrative APIs.' },
        { status: 403 }
      );
    }

    return NextResponse.next();
  }

  // Protect admin dashboard pages
  if (pathname.startsWith('/admin')) {
    const sessionToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    const userRole = request.cookies.get('fiyma_role')?.value;

    // 1. Unauthenticated users are redirected to login
    if (!sessionToken) {
      const loginUrl = new URL('/signin', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      loginUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(loginUrl);
    }

    // 2. Customers are blocked and redirected to the home page with an unauthorized error
    if (userRole === 'CUSTOMER') {
      const homeUrl = new URL('/', request.url);
      homeUrl.searchParams.set('error', 'unauthorized');
      return NextResponse.redirect(homeUrl);
    }

    // 3. Convenience: redirect /admin root directly to /admin/dashboard
    if (pathname === '/admin') {
      const dashboardUrl = new URL('/admin/dashboard', request.url);
      return NextResponse.redirect(dashboardUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
};
