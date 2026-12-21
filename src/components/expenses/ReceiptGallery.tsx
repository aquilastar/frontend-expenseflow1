import { useState } from 'react';
import { FileText, Trash2, Eye } from 'lucide-react';
import { Receipt } from '../../services/receiptAPI';
import ConfirmDialog from '../ui/ConfirmDialog';
import { handleApiError } from '../../services/api';

interface ReceiptGalleryProps {
  receipts: Receipt[];
  onView: (index: number) => void;
  onDelete?: (receiptId: string) => Promise<void>;
  canDelete?: boolean;
  loading?: boolean;
}

export const ReceiptGallery: React.FC<ReceiptGalleryProps> = ({
  receipts,
  onView,
  onDelete,
  canDelete = false,
  loading = false
}) => {
  const [deleteConfirm, setDeleteConfirm] = useState<{id: string, name: string} | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const confirmDelete = async () => {
    if (!onDelete || !deleteConfirm) return;
    setDeleteLoading(true);
    setDeleteError('');
    try {
      await onDelete(deleteConfirm.id);
      setDeleteConfirm(null);
    } catch (error) {
      setDeleteError(handleApiError(error, 'Could not delete this receipt.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  // Empty state
  if (receipts.length === 0 && !loading) {
    return (
      <div className="text-center py-12 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
        <p className="text-gray-500 dark:text-gray-400">No receipts uploaded yet</p>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {receipts.map((receipt, index) => (
        <div
          key={receipt._id}
          className="relative group bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <div
            onClick={() => onView(index)}
            className="aspect-square cursor-pointer hover:opacity-75 transition-opacity flex items-center justify-center bg-gray-100 dark:bg-gray-700"
          >
            <FileText className="w-16 h-16 text-blue-600 dark:text-blue-400" />
          </div>

          {/* Action overlay */}
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button
              onClick={() => onView(index)}
              className="p-2 bg-white rounded-full hover:bg-gray-100"
              title="View"
            >
              <Eye className="w-5 h-5 text-gray-700" />
            </button>
            {canDelete && onDelete && (
              <button
                onClick={() => {
                  setDeleteError('');
                  setDeleteConfirm({id: receipt._id, name: receipt.fileName});
                }}
                className="p-2 bg-white rounded-full hover:bg-red-100"
                title="Delete"
              >
                <Trash2 className="w-5 h-5 text-red-600" />
              </button>
            )}
          </div>

          {/* File info */}
          <div className="p-2 bg-white dark:bg-gray-800">
            <p className="text-xs text-gray-600 dark:text-gray-400 truncate">
              {receipt.fileName}
            </p>
            <p className="text-xs text-gray-500">
              {(receipt.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        </div>
      ))}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Receipt"
        message={`Are you sure you want to delete ${deleteConfirm?.name}? This action cannot be undone.`}
        confirmLabel={deleteLoading ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteLoading}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => !deleteLoading && setDeleteConfirm(null)}
      />
    </div>
  );
};
