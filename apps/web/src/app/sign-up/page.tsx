import Link from "next/link";
import { AuthCard } from "@/components/auth-card";
import { AuthForm } from "@/components/auth-form";
import { redirectAwayWhenSignedIn } from "@/lib/server/page-session";
import { register } from "@/server/auth-actions";

export default async function SignUpPage() {
  await redirectAwayWhenSignedIn("/");
  return (
    <AuthCard
      title="Create your account"
      description="No email confirmation needed. You're signed in right away."
      footer={
        <span>
          Already have an account?{" "}
          <Link href="/sign-in" className="underline underline-offset-4">
            Sign in
          </Link>
        </span>
      }
    >
      <AuthForm
        action={register}
        submitLabel="Create account"
        fields={[
          { name: "name", label: "Name", type: "text", autoComplete: "name" },
          { name: "email", label: "Email", type: "email", autoComplete: "username" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password" },
        ]}
      />
    </AuthCard>
  );
}
