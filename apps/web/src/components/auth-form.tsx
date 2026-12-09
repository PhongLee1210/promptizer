"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { PASSWORD_MISMATCH_MESSAGE } from "@promptizer/shared";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AuthFormState } from "@/server/auth-actions";

export interface FormField {
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
}

interface AuthFormProps {
  action: (previous: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  fields: FormField[];
  submitLabel: string;
  confirmPasswordField?: { name: string; mustMatch: string };
}

const INITIAL_STATE: AuthFormState = { values: {}, fieldErrors: {} };

export function AuthForm({ action, fields, submitLabel, confirmPasswordField }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
  const [mismatchErrors, setMismatchErrors] = useState<AuthFormState["fieldErrors"]>();
  const formRef = useRef<HTMLFormElement>(null);
  const { values, formError, notice } = state;
  const fieldErrors = mismatchErrors ?? state.fieldErrors;

  useEffect(() => {
    if (state.notice) {
      formRef.current?.reset();
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (
      confirmPasswordField &&
      formData.get(confirmPasswordField.name) !== formData.get(confirmPasswordField.mustMatch)
    ) {
      setMismatchErrors({ [confirmPasswordField.name]: PASSWORD_MISMATCH_MESSAGE });
      return;
    }
    setMismatchErrors(undefined);
    startTransition(() => formAction(formData));
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        {notice && (
          <Alert>
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {fields.map((field) => (
          <Field key={field.name} data-invalid={fieldErrors[field.name] ? true : undefined}>
            <FieldLabel htmlFor={field.name} className="text-xs font-semibold text-muted-foreground">
              {field.label}
            </FieldLabel>
            <Input
              id={field.name}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              defaultValue={values[field.name]}
              required
              aria-invalid={fieldErrors[field.name] ? true : undefined}
            />
            {fieldErrors[field.name] && <FieldError>{fieldErrors[field.name]}</FieldError>}
          </Field>
        ))}
        <Button type="submit" disabled={pending}>
          {pending ? "Please wait…" : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}
