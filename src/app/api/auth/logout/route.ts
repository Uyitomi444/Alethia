import { NextRequest, NextResponse } from "next/server";
import { supabaseCookieOptions } from "@/lib/supabase/cookieOptions";
import { createServerClient } from "@supabase/ssr";
import { logAuditEvent } from "@/lib/audit";
import type { Database } from "@/lib/supabase/types";

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const response = NextResponse.json({ success: true, message: "Logged out successfully" });

    const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
      cookieOptions: supabaseCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      await logAuditEvent({
        actorId: user.id,
        action: "AUTH_LOGOUT",
        entity: "profiles",
        entityId: user.id,
      });
      await supabase.auth.signOut();
    }

    return response;
  } catch (err: any) {
    console.error("Logout error:", err);
    return NextResponse.json({ success: true });
  }
}
