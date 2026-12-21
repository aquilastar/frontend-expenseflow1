// components/expenses/ExpenseApprovalActions.tsx
import React, { useState } from "react";
import { CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";
import { usePermissions } from "../../hooks/userPermissions";
import { expenseAPI } from "../../services/expenseAPI";
import { parseApiError } from "../../services/api";
import { useCompany } from "../../contexts/CompanyContext";
import ExpenseStatusBadge from "./ExpenseStatusBadge";

interface ExpenseApprovalActionsProps {
  expenseId: string;
  currentStatus: string;
  amount: number;
  description: string;
  onApprove?: () => void;
  onReject?: () => void;
  onPaid?: () => void;
  onReload?: () => void;
  showConfirmation?: boolean;
  compact?: boolean;
}

const ExpenseApprovalActions: React.FC<ExpenseApprovalActionsProps> = ({
  expenseId,
  currentStatus,
  amount,
  description,
  onApprove,
  onReject,
  onPaid,
  onReload,
  showConfirmation = false,
  compact = false,
}) => {
  const { hasPermission, isAdmin, isManager } = usePermissions();
  const { company } = useCompany();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [reloadRequired, setReloadRequired] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const expenseThreshold = company?.settings?.expenseThreshold;
  const managerNeedsAdmin =
    currentStatus === "pending" &&
    isManager() &&
    expenseThreshold != null &&
    amount > expenseThreshold;

  const showActionError = (
    actionError: unknown,
    fallback: string,
    field?: string,
  ) => {
    const parsed = parseApiError(actionError, fallback);
    const message = parsed.message;
    const status = parsed.status;
    const isWrongStatusConflict =
      /not pending|cannot be modified|unless approved|only .*approved|not approved|wrong status/i.test(
        message,
      );

    if (field && parsed.fieldErrors[field]) {
      setReasonError(parsed.fieldErrors[field]);
      setError(null);
    } else {
      setError(message);
    }
    setReloadRequired(status === 409 && !isWrongStatusConflict);
  };

  const reloadAndRetry = () => {
    setError(null);
    setReloadRequired(false);
    onReload?.();
  };

  const handleMarkAsPaid = async () => {
    setLoading(true);
    setError(null);
    setReloadRequired(false);

    try {
      await expenseAPI.markAsPaid(expenseId);
      onPaid?.();
    } catch (err: unknown) {
      showActionError(err, "An error occurred while marking the expense as paid");
    } finally {
      setLoading(false);
    }
  };

  const PERMISSIONS = {
    EDIT_EXPENSES: "EDIT_EXPENSES",
  };

  // Check if user has permission
  if (!hasPermission(PERMISSIONS.EDIT_EXPENSES)) {
    return null;
  }

  if (currentStatus === "approved") {
    return (
      <div className="flex flex-col gap-2">
        <ExpenseStatusBadge
          status="approved"
          showDetails={true}
          size={compact ? "sm" : "md"}
        />
        {isAdmin() && (
          <button
            onClick={handleMarkAsPaid}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Marking as paid..." : "Mark as paid"}
          </button>
        )}
        {error && (
          <div className="text-sm text-red-700 dark:text-red-300">
            <p>{error}</p>
            {reloadRequired && (
              <button
                onClick={reloadAndRetry}
                disabled={!onReload}
                className="mt-1 underline disabled:opacity-50"
              >
                Reload and try again
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  // Only show approve and reject actions if status is pending
  if (currentStatus !== "pending") {
    return (
      // Line 54 in ExpenseApprovalActions.tsx
      <ExpenseStatusBadge
        status={currentStatus as "pending" | "approved" | "rejected" | "paid"}
        showDetails={true}
        size={compact ? "sm" : "md"}
      />
    );
  }

  // Handle approve
  const handleApprove = async () => {
    if (managerNeedsAdmin) {
      setError("Admin approval required");
      return;
    }

    if (showConfirmation && !showConfirmDialog) {
      setActionType("approve");
      setShowConfirmDialog(true);
      return;
    }

    setLoading(true);
    setError(null);
    setReloadRequired(false);

    try {
      const response = await expenseAPI.approveExpense(expenseId);

      if (response.success) {
        console.log("✅ Expense approved successfully");
        setShowConfirmDialog(false);
        setActionType(null);
        onApprove?.();
      } else {
        setError(response.message || "Failed to approve expense");
      }
    } catch (err: unknown) {
      showActionError(err, "An error occurred while approving");
    } finally {
      setLoading(false);
    }
  };

  // Handle reject
  const handleReject = async () => {
    if (showConfirmation && !showConfirmDialog) {
      setActionType("reject");
      setShowConfirmDialog(true);
      return;
    }

    const reason = rejectReason.trim();
    if (!reason) {
      setReasonError("Rejection reason is required.");
      return;
    }
    if (reason.length > 1000) {
      setReasonError("Rejection reason must be 1000 characters or fewer.");
      return;
    }

    setReasonError(null);
    setLoading(true);
    setError(null);
    setReloadRequired(false);

    try {
      const response = await expenseAPI.rejectExpense(
        expenseId,
        reason,
      );

      if (response.success) {
        console.log("✅ Expense rejected successfully");
        setShowConfirmDialog(false);
        setActionType(null);
        setRejectReason("");
        onReject?.();
      } else {
        setError(response.message || "Failed to reject expense");
      }
    } catch (err: unknown) {
      showActionError(err, "An error occurred while rejecting", "reason");
    } finally {
      setLoading(false);
    }
  };

  // Confirmation Dialog
  const ConfirmDialog = () => (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
        onClick={() => setShowConfirmDialog(false)}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-card rounded-lg shadow-2xl max-w-md w-full p-6 pointer-events-auto"
          role="dialog"
          aria-modal="true"
        >
          <h2 className="text-lg font-bold text-foreground mb-4">
            {actionType === "approve" ? "Approve Expense" : "Reject Expense"}
          </h2>

          {/* Expense Details */}
          <div className="bg-muted/50 rounded-lg p-3 mb-4">
            <div className="space-y-2">
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="text-sm font-semibold text-foreground">
                  ${amount.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Description</p>
                <p className="text-sm text-foreground">{description}</p>
              </div>
            </div>
          </div>

          {/* Reject Reason (if rejecting) */}
          {actionType === "reject" && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-2 block">
                Rejection Reason *
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  setReasonError(null);
                }}
                placeholder="Why are you rejecting this expense?"
                rows={3}
                required
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
              {reasonError && (
                <p className="mt-1 text-sm text-red-600" role="alert">
                  {reasonError}
                </p>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              {reloadRequired && (
                <button
                  onClick={reloadAndRetry}
                  disabled={!onReload}
                  className="mt-1 text-sm underline disabled:opacity-50"
                >
                  Reload and try again
                </button>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setShowConfirmDialog(false)}
              disabled={loading}
              className="flex-1 px-4 py-2 rounded-lg border border-border text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={actionType === "approve" ? handleApprove : handleReject}
              disabled={loading || (actionType === "approve" && managerNeedsAdmin)}
              className={`flex-1 px-4 py-2 rounded-lg text-white font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                actionType === "approve"
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {actionType === "approve" ? "Approve" : "Reject"}
            </button>
          </div>
          {actionType === "approve" && managerNeedsAdmin && (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              Admin approval required.
            </p>
          )}
        </div>
      </div>
    </>
  );

  if (compact) {
    return (
      <>
        <div className="flex items-center gap-2">
          <button
            onClick={handleApprove}
            disabled={loading || managerNeedsAdmin}
            title="Approve"
            className="p-1.5 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={handleReject}
            disabled={loading}
            title="Reject"
            className="p-1.5 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <XCircle className="w-4 h-4" />
            )}
          </button>
        </div>

        {managerNeedsAdmin && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Admin approval required.
          </p>
        )}
        {error && (
          <div className="mt-2 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-red-600 dark:text-red-400">
              <p>{error}</p>
              {reloadRequired && (
                <button
                  onClick={reloadAndRetry}
                  disabled={!onReload}
                  className="mt-1 underline disabled:opacity-50"
                >
                  Reload and try again
                </button>
              )}
            </div>
          </div>
        )}

        {showConfirmDialog && <ConfirmDialog />}
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2">
          <button
            onClick={handleApprove}
            disabled={loading || managerNeedsAdmin}
            className="flex-1 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <CheckCircle className="w-5 h-5" />
            )}
            Approve
          </button>
          <button
            onClick={handleReject}
            disabled={loading}
            className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            Reject
          </button>
        </div>

        {managerNeedsAdmin && (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            Admin approval required.
          </p>
        )}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-700 dark:text-red-300">
              <p>{error}</p>
              {reloadRequired && (
                <button
                  onClick={reloadAndRetry}
                  disabled={!onReload}
                  className="mt-1 underline disabled:opacity-50"
                >
                  Reload and try again
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {showConfirmDialog && <ConfirmDialog />}
    </>
  );
};

export default ExpenseApprovalActions;
