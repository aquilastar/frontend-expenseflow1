import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authAPI, parseApiError } from "../services/api";
import { FieldError } from "../components/ui/FieldError";
import { useAuth } from "../contexts/AuthContext";

const VerifyEmailPage = () => {
  const { refreshProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const startedForToken = useRef<string | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!token) {
      setError("Verification token is missing.");
      setFieldErrors({ token: "Verification token is missing." });
      setLoading(false);
      return;
    }
    if (startedForToken.current === token) return;
    startedForToken.current = token;

    const verifyEmail = async () => {
      try {
        const response = await authAPI.verifyEmail(token);
        await refreshProfile();
        setMessage(response.message || "Your email has been verified.");
      } catch (requestError: unknown) {
        const parsed = parseApiError(
          requestError,
          "Could not verify this email address.",
        );
        setError(parsed.message);
        setFieldErrors(parsed.fieldErrors);
      } finally {
        setLoading(false);
      }
    };

    void verifyEmail();
  }, [token, refreshProfile]);

  return (
    <section className="max-w-md mx-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 text-center">
      <h1 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">
        Email verification
      </h1>
      {loading && <p className="text-gray-600 dark:text-gray-300">Verifying your email...</p>}
      {message && (
        <p className="text-green-700 dark:text-green-300" role="status">
          {message}
        </p>
      )}
      {error && (
        <>
          <p className="text-red-600" role="alert">
            {error}
          </p>
          <div className="mt-2">
            <FieldError errors={fieldErrors} field="token" />
          </div>
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
            Log in to request another verification email.
          </p>
        </>
      )}
      {!loading && (
        <Link
          to="/login"
          className="inline-block mt-5 text-blue-600 dark:text-blue-400 hover:underline"
        >
          Continue to login
        </Link>
      )}
    </section>
  );
};

export default VerifyEmailPage;
