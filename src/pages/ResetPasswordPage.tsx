import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useAuth } from "../contexts/AuthContext";
import { authAPI, parseApiError } from "../services/api";
import { FieldError } from "../components/ui/FieldError";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const token = searchParams.get("token");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const handleForgotPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setNotice("");
    setLoading(true);
    try {
      const response = await authAPI.forgotPassword(email);
      setNotice(response.message);
    } catch (requestError) {
      const fallback =
        axios.isAxiosError(requestError) && requestError.response?.status === 429
          ? "Too many reset requests. Please try again later."
          : "Could not request a password reset.";
      const parsed = parseApiError(requestError, fallback);
      setFieldErrors(parsed.fieldErrors);
      setError(parsed.status === 429 ? `${parsed.message} Try again later.` : parsed.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});

    if (!token) {
      setFieldErrors({ token: "Reset token is missing." });
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setFieldErrors({
        newPassword: "Use at least 8 characters, including a letter and a digit.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }

    setLoading(true);
    try {
      await authAPI.resetPassword(token, newPassword);
      logout(false);
      toast.success("Password reset. Please sign in with your new password.");
      navigate("/login", { replace: true });
    } catch (requestError) {
      const parsed = parseApiError(
        requestError,
        "Could not reset your password.",
      );
      setFieldErrors(parsed.fieldErrors);
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-md mx-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
      <h1 className="text-2xl font-bold mb-6 text-center text-gray-800 dark:text-white">
        {token ? "Reset your password" : "Forgot your password?"}
      </h1>

      {token ? (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={8}
              pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}"
              title="Use at least 8 characters, including a letter and a digit."
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
            <FieldError errors={fieldErrors} field="newPassword" />
          </div>
          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
            >
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
            <FieldError errors={fieldErrors} field="confirmPassword" />
          </div>
          <FieldError errors={fieldErrors} field="token" />
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg disabled:opacity-50"
          >
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleForgotPassword} className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Enter your email address and we will send a password reset link if
            an account is eligible.
          </p>
          <div>
            <label
              htmlFor="reset-email"
              className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300"
            >
              Email
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
            <FieldError errors={fieldErrors} field="email" />
          </div>
          {error && (
            <p className="text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="text-sm text-green-700 dark:text-green-300" role="status">
              {notice}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">
        <Link to="/login" className="text-blue-600 dark:text-blue-400 hover:underline">
          Back to login
        </Link>
      </p>
    </section>
  );
};

export default ResetPasswordPage;
