"use client";

import { useActionState, useEffect } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { updateProfileAction, type AuthActionState } from "@/actions/auth";

interface ProfileFormProps {
  email: string;
  initialFullName: string;
  initialPhone: string;
}

const initialState: AuthActionState = {
  ok: false,
};

export function ProfileForm({
  email,
  initialFullName,
  initialPhone,
}: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState
  );

  useEffect(() => {
    if (state.ok && state.message) {
      toast.success(state.message);
    }
  }, [state]);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.message && !state.ok ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.message && state.ok ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-primary/25 bg-accent/70 px-3.5 py-3 text-sm text-accent-foreground"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-sm font-medium text-foreground"
        >
          Email Akun
        </label>
        <input
          id="email"
          type="email"
          value={email}
          disabled
          readOnly
          className="h-11 w-full cursor-not-allowed rounded-xl border border-border bg-muted px-3.5 text-sm text-muted-foreground"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="fullName"
          className="block text-sm font-medium text-foreground"
        >
          Nama Lengkap
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          defaultValue={initialFullName}
          autoComplete="name"
          required
          placeholder="Masukkan nama lengkap"
          className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
        {state.fieldErrors?.fullName?.[0] ? (
          <p className="text-xs text-destructive">
            {state.fieldErrors.fullName[0]}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="phone"
          className="block text-sm font-medium text-foreground"
        >
          Nomor WhatsApp / HP
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          autoComplete="tel"
          inputMode="tel"
          required
          placeholder="081234567890"
          className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
        {state.fieldErrors?.phone?.[0] ? (
          <p className="text-xs text-destructive">
            {state.fieldErrors.phone[0]}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-6"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          <>
            <Save className="h-4 w-4" />
            Simpan Perubahan
          </>
        )}
      </button>
    </form>
  );
}
