import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';

export const inputClass =
  'w-full min-h-11 rounded-xl border border-border bg-surface px-3 text-text placeholder:text-muted/70 focus:border-accent focus:outline-none aria-[invalid=true]:border-danger';

interface FieldWrapperProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}

export function FieldWrapper({ label, error, hint, className, children }: FieldWrapperProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-muted text-sm font-medium">
        {label}
      </label>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-error`} className="text-danger text-sm">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  wrapperClassName?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, wrapperClassName, className, ...props },
  ref,
) {
  return (
    <FieldWrapper label={label} error={error} hint={hint} className={wrapperClassName}>
      {(id, describedBy) => (
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, className)}
          {...props}
        />
      )}
    </FieldWrapper>
  );
});

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  wrapperClassName?: string;
}

export function SelectField({
  label,
  error,
  wrapperClassName,
  className,
  children,
  ...props
}: SelectFieldProps) {
  return (
    <FieldWrapper label={label} error={error} className={wrapperClassName}>
      {(id, describedBy) => (
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, 'appearance-auto', className)}
          {...props}
        >
          {children}
        </select>
      )}
    </FieldWrapper>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  wrapperClassName?: string;
}

export function TextAreaField({
  label,
  error,
  wrapperClassName,
  className,
  ...props
}: TextAreaFieldProps) {
  return (
    <FieldWrapper label={label} error={error} className={wrapperClassName}>
      {(id, describedBy) => (
        <textarea
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, 'min-h-20 py-2', className)}
          {...props}
        />
      )}
    </FieldWrapper>
  );
}
