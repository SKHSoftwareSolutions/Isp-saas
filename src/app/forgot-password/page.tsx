import { AuthLayout } from "@/components/auth/AuthLayout";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a link to choose a new password."
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
