"use client";

import { useId, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";

const noSubscription = () => () => {};

/** False until React takes over, when submitting would bypass our handlers. */
function useHydrated() {
  return useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
}

export function Field({
  label,
  hint,
  ...input
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        required
        aria-describedby={hint && `${id}-hint`}
        className="mt-1 block min-h-11 w-full rounded-md border border-slate-500 px-3"
        {...input}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Checkbox({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="flex gap-3">
      <input type="checkbox" name={name} required className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </label>
  );
}

const variants = {
  primary: "bg-brand text-on-brand hover:bg-brand-hover",
  secondary: "border border-slate-500 hover:bg-surface",
  danger: "border border-danger text-danger hover:bg-red-50 dark:hover:bg-red-950",
};

export function Button({
  variant = "primary",
  pending,
  className = "",
  onClick,
  ...button
}: ComponentProps<"button"> & { variant?: keyof typeof variants; pending?: boolean }) {
  const hydrated = useHydrated();
  return (
    <button
      type="submit"
      disabled={!hydrated}
      // Not "disabled" while pending, because that would drop the keyboard focus.
      aria-disabled={pending}
      onClick={pending ? (event) => event.preventDefault() : onClick}
      className={`button ${variants[variant]} ${className}`}
      {...button}
    />
  );
}

export interface Status {
  kind: "error" | "success";
  text: string;
}

/** Both regions are always rendered, so that screen readers announce changes. */
export function StatusMessage({ status }: { status?: Status | null }) {
  return (
    <div className="font-medium">
      <p role="alert" className="text-danger">
        {status?.kind === "error" && status.text}
      </p>
      <p role="status" className="text-success">
        {status?.kind === "success" && status.text}
      </p>
    </div>
  );
}
