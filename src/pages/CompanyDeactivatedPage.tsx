import { Link } from "react-router-dom";

const CompanyDeactivatedPage = () => (
  <section className="mx-auto mt-10 max-w-xl rounded-lg border border-amber-300 bg-white p-8 text-center shadow dark:border-amber-700 dark:bg-gray-800">
    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
      Company deactivated
    </h1>
    <p className="mt-4 text-gray-700 dark:text-gray-300">
      Your company has been deactivated, so access to its workspace is
      unavailable.
    </p>
    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
      Please contact your company administrator for help restoring access.
    </p>
    <Link
      to="/login"
      className="mt-6 inline-block rounded bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
    >
      Back to login
    </Link>
  </section>
);

export default CompanyDeactivatedPage;
