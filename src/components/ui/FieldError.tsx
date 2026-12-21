import type { ParsedApiError } from "../../services/api";

interface FieldErrorProps {
  errors: ParsedApiError["fieldErrors"];
  field: string;
}

export const FieldError = ({ errors, field }: FieldErrorProps) => {
  const message = errors[field];
  if (!message) return null;

  return (
    <p className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
      {message}
    </p>
  );
};

interface FieldErrorListProps {
  errors: ParsedApiError["fieldErrors"];
}

export const FieldErrorList = ({ errors }: FieldErrorListProps) => {
  const entries = Object.entries(errors);
  if (entries.length === 0) return null;

  return (
    <div className="space-y-1" role="alert">
      {entries.map(([field, message]) => (
        <p key={field} className="text-sm text-red-600 dark:text-red-400">
          {field}: {message}
        </p>
      ))}
    </div>
  );
};
