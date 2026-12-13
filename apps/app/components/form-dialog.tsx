"use client";

import type { FormEvent, ReactNode } from "react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";

/**
 * A modal form: title, optional description, the fields, an error line, Cancel and submit.
 * `onSubmit` gets the form and returns an error to show, or nothing to close the modal.
 * With `trigger` it opens from its own ghost button; without, `open` and `onOpenChange` control it.
 * Closing clears the error and calls `onClose`.
 */
export function FormDialog({
  trigger,
  open,
  onOpenChange,
  onClose,
  title,
  description,
  submitLabel,
  pendingLabel,
  destructive = false,
  disabled = false,
  onSubmit,
  children,
}: {
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  title: ReactNode;
  description?: ReactNode;
  submitLabel: string;
  pendingLabel: string;
  destructive?: boolean;
  disabled?: boolean;
  onSubmit: (form: HTMLFormElement) => Promise<string | undefined>;
  children?: ReactNode;
}) {
  const t = useT();
  const [ownOpen, setOwnOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const change = useCallback(
    (next: boolean) => {
      setOwnOpen(next);
      onOpenChange?.(next);
      if (!next) {
        setError(null);
        setPending(false);
        onClose?.();
      }
    },
    [onClose, onOpenChange]
  );

  const submit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setPending(true);
      setError(null);
      const failure = await onSubmit(e.currentTarget);
      if (failure) {
        setError(failure);
        setPending(false);
      } else {
        change(false);
      }
    },
    [change, onSubmit]
  );

  const label = pending ? pendingLabel : submitLabel;
  const danger = destructive ? "text-destructive hover:text-destructive" : "";
  return (
    <Dialog onOpenChange={change} open={open ?? ownOpen}>
      {trigger ? (
        <DialogTrigger
          render={<Button className={danger} size="sm" variant="ghost" />}
        >
          {trigger}
        </DialogTrigger>
      ) : null}
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>
          {children}
          {error ? <p className="text-destructive text-sm">{error}</p> : null}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("Cancel")}
            </DialogClose>
            <Button
              disabled={pending || disabled}
              type="submit"
              variant={destructive ? "destructive" : "default"}
            >
              {label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
