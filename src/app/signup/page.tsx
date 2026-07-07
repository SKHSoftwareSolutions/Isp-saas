import { AuthLayout } from "@/components/auth/AuthLayout";
import { SignupWizard } from "./signup-wizard";

export default function SignupPage() {
  return (
    <AuthLayout title="Set up your ISP" subtitle="Takes about a minute — no credit card needed.">
      <SignupWizard />
    </AuthLayout>
  );
}
