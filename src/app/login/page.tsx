import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to manage your clients and billing.">
      <LoginForm />
    </AuthLayout>
  );
}
