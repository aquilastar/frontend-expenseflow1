import { useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "../../contexts/AuthContext";
import { authAPI, parseApiError } from "../../services/api";
import { FieldErrorList } from "../ui/FieldError";

const EmailVerificationBanner = () => {
  const { user, refreshProfile } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (user?.emailVerified !== false || dismissed) return null;

  const resendVerification = async () => {
    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      const response = await authAPI.resendVerification();
      toast.success(response.message || "Verification email sent.");
      setDismissed(true);
    } catch (requestError) {
      if (axios.isAxiosError(requestError) && requestError.response?.status === 409) {
        await refreshProfile();
        setDismissed(true);
      } else {
        const fallback =
          axios.isAxiosError(requestError) && requestError.response?.status === 429
            ? "Too many requests. Please try again later."
            : "Could not resend the verification email.";
        const parsed = parseApiError(requestError, fallback);
        setError(parsed.message);
        setFieldErrors(parsed.fieldErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-100"
      role="status"
    >
      <div>
        <p className="text-sm font-medium">Your email address is not verified.</p>
        {error && <p className="mt-1 text-sm text-red-600" role="alert">{error}</p>}
        <FieldErrorList errors={fieldErrors} />
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={resendVerification}
          disabled={loading}
          className="rounded bg-amber-700 px-3 py-2 text-sm text-white disabled:opacity-50"
        >
          {loading ? "Sending..." : "Resend verification email"}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss email verification notice"
          className="text-sm underline"
        >
          Dismiss
        </button>
      </div>
    </aside>
  );
};

export default EmailVerificationBanner;
