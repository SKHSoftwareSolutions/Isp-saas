import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a password with at least 8 characters.">
      {user ? (
        <ResetPasswordForm />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink">This reset link is invalid or has expired.</p>
          <Link href="/forgot-password" className="text-sm font-semibold text-teal">
            Request a new link
          </Link>
        </div>
      )}
    </AuthLayout>
  );
}
