import React, { useState } from "react";
import { authAPI, parseApiError, type RegisterData } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useCompany } from "../../contexts/CompanyContext";
import {
  getPhoneInputProps,
  isValidPhoneNumber,
  PHONE_ERROR_MESSAGE,
} from "../../utils/phoneValidator";
import toast from "react-hot-toast";
import { FieldError } from "../ui/FieldError";

interface RegisterFormProps {
  onSuccess: (nextStep: "create_company" | "complete") => void;
  onToggleToLogin: () => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({
  onSuccess,
  onToggleToLogin,
}) => {
  const { login } = useAuth();
  const { fetchCompany } = useCompany();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phone: "",
    registerAsAdmin: false,
    invitationToken: "",
  });
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [registrationType, setRegistrationType] = useState<"admin" | "manager">(
    "manager",
  );
  const [invitationToken, setInvitationToken] = useState("");

  const handleRegistrationTypeChange = (type: "admin" | "manager") => {
    setRegistrationType(type);
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next.registerAsAdmin;
      return next;
    });
  };

  // Check URL for invitation token
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) {
      setInvitationToken(token);
      setRegistrationType("manager");
      setFormData((prev) => ({ ...prev, invitationToken: token }));
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFieldErrors({});
    setError("");

    if (
      formData.password.length < 8 ||
      !/[A-Za-z]/.test(formData.password) ||
      !/\d/.test(formData.password)
    ) {
      setFieldErrors({
        password:
          "Password must be at least 8 characters and contain a letter and a digit.",
      });
      setLoading(false);
      return;
    }

    if (formData.phone && !isValidPhoneNumber(formData.phone)) {
      setFieldErrors({ phone: PHONE_ERROR_MESSAGE });
      setLoading(false);
      return;
    }

    try {
      // Prepare registration data
      const registrationData: RegisterData = {
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      };

      // Add registration type based on selection
      if (registrationType === "admin") {
        registrationData.registerAsAdmin = true;
      } else if (invitationToken) {
        registrationData.invitationToken = invitationToken;
      }

      const response = await authAPI.register(registrationData);

      if (response.success) {
        const loginResult = await login(formData.email, formData.password);
        if (!loginResult.success) {
          setError(loginResult.message);
          return;
        }
        await fetchCompany();
        toast.success("Account created successfully!");
        onSuccess(response.nextStep);
      }
    } catch (err: unknown) {
      const parsed = parseApiError(err, "Could not create account.");
      setFieldErrors(parsed.fieldErrors);
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 transition-all">
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-800 dark:text-white">
        Join ExpenseFlow
      </h2>
      {error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {invitationToken ? (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-blue-600 dark:text-blue-400 text-sm">
            🎉 You've been invited to join a company! Please complete your
            registration.
          </p>
          <FieldError errors={fieldErrors} field="invitationToken" />
        </div>
      ) : (
        <div className="mb-4">
          <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
            Registration Type
          </label>
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="registrationType"
                checked={registrationType === "admin"}
                onChange={() => handleRegistrationTypeChange("admin")}
                className="mr-2"
              />
              <span>Register as Company Admin</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="registrationType"
                checked={registrationType === "manager"}
                onChange={() => handleRegistrationTypeChange("manager")}
                className="mr-2"
              />
              <span>Register as Manager (via invitation)</span>
            </label>
          </div>
          <FieldError errors={fieldErrors} field="registerAsAdmin" />
        </div>
      )}

      {registrationType === "manager" && !invitationToken && (
        <div className="mb-4">
          <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
            Invitation Token
          </label>
          <input
            type="text"
            name="invitationToken"
            value={invitationToken}
            onChange={(e) => {
              setInvitationToken(e.target.value);
              setFieldErrors((previous) => {
                const next = { ...previous };
                delete next.invitationToken;
                return next;
              });
              setFormData((prev) => ({
                ...prev,
                invitationToken: e.target.value,
              }));
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
            placeholder="Enter invitation token (if you have one)"
          />
          <FieldError errors={fieldErrors} field="invitationToken" />
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
              First Name
            </label>
            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
              placeholder="First name"
            />
            <FieldError errors={fieldErrors} field="firstName" />
          </div>
          <div>
            <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
              Last Name
            </label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
              placeholder="Last name"
            />
            <FieldError errors={fieldErrors} field="lastName" />
          </div>
        </div>

        <div className="mb-4">
          <label
            className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2"
            htmlFor="email"
          >
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
            placeholder="Enter your email"
          />
          <FieldError errors={fieldErrors} field="email" />
        </div>

        <div className="mb-4">
          <label
            className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2"
            htmlFor="password"
          >
            Password
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            minLength={8}
            pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}"
            title="Use at least 8 characters, including a letter and a digit."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
            placeholder="Create a password"
          />
          <FieldError errors={fieldErrors} field="password" />
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 dark:text-gray-300 text-sm font-bold mb-2">
            Phone (Optional)
          </label>
          <input
            {...getPhoneInputProps()}
            name="phone"
            id="phone"
            value={formData.phone}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white transition-all"
          />
          <FieldError errors={fieldErrors} field="phone" />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 transition-all flex justify-center items-center"
        >
          {loading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          ) : (
            "Create Account"
          )}
        </button>
      </form>

      <div className="mt-4 text-center">
        <p className="text-gray-600 dark:text-gray-400">
          Already have an account?{" "}
          <button
            onClick={onToggleToLogin}
            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium transition-all"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export default RegisterForm;
