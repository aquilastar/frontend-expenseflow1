import { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { Receipt } from '../../services/receiptAPI';
import receiptAPI from '../../services/receiptAPI';
import { handleApiError } from '../../services/api';

interface ReceiptModalProps {
  expenseId: string;
  receipts: Receipt[];
  initialIndex: number;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  expenseId,
  receipts,
  initialIndex,
  onClose
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const currentReceipt = receipts[currentIndex];
  const mediaRef = useRef<HTMLImageElement | HTMLIFrameElement | null>(null);
  const expiresAtRef = useRef<number | null>(null);
  const retryAttemptedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const isPdf = currentReceipt.fileType.toLowerCase().includes('pdf');

  const fetchAndSetUrl = async () => {
    const result = await receiptAPI.getReceiptUrl(expenseId, currentReceipt._id);
    expiresAtRef.current = new Date(result.expiresAt).getTime();
    if (mediaRef.current) mediaRef.current.src = result.url;
  };

  useEffect(() => {
    retryAttemptedRef.current = false;
    expiresAtRef.current = null;
    setError('');
    setLoading(true);
    let active = true;

    receiptAPI
      .getReceiptUrl(expenseId, currentReceipt._id)
      .then((result) => {
        if (!active) return;
        expiresAtRef.current = new Date(result.expiresAt).getTime();
        if (mediaRef.current) mediaRef.current.src = result.url;
        setLoading(false);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(handleApiError(requestError, 'Could not load this receipt.'));
        setLoading(false);
      });

    return () => {
      active = false;
      mediaRef.current?.removeAttribute('src');
    };
  }, [expenseId, currentReceipt._id]);

  const handleMediaError = async () => {
    const expired =
      expiresAtRef.current !== null && Date.now() >= expiresAtRef.current;
    if (expired && !retryAttemptedRef.current) {
      retryAttemptedRef.current = true;
      setLoading(true);
      setError('');
      try {
        await fetchAndSetUrl();
        setLoading(false);
      } catch (requestError) {
        setError(handleApiError(requestError, 'Could not reload this receipt.'));
        setLoading(false);
      }
      return;
    }

    setError('This receipt could not be loaded.');
    setLoading(false);
  };

  const handleDownload = async () => {
    setDownloading(true);
    setError('');
    try {
      const { url } = await receiptAPI.getReceiptUrl(
        expenseId,
        currentReceipt._id,
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = currentReceipt.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (requestError) {
      setError(handleApiError(requestError, 'Could not download this receipt.'));
    } finally {
      setDownloading(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePrevious();
      if (e.key === 'ArrowRight') handleNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, receipts.length, onClose]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : receipts.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < receipts.length - 1 ? prev + 1 : 0));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full max-w-6xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between text-white z-10">
          <div>
            <h3 className="font-medium">{currentReceipt.fileName}</h3>
            <p className="text-sm text-gray-300">
              {currentIndex + 1} of {receipts.length}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              aria-label={`Download ${currentReceipt.fileName}`}
            >
              {downloading ? (
                <span className="text-xs">Loading...</span>
              ) : (
                <Download className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="h-full flex items-center justify-center pt-16">
          {isPdf ? (
            <iframe
              ref={(element) => {
                mediaRef.current = element;
              }}
              onError={handleMediaError}
              className="w-full h-full bg-white rounded-lg"
              title={currentReceipt.fileName}
            />
          ) : (
            <img
              ref={(element) => {
                mediaRef.current = element;
              }}
              onError={handleMediaError}
              alt={currentReceipt.fileName}
              className="max-w-full max-h-full object-contain"
            />
          )}
          {loading && (
            <p className="absolute text-white" role="status">Loading receipt...</p>
          )}
          {error && (
            <p className="absolute bottom-4 rounded bg-red-900/90 px-3 py-2 text-sm text-white" role="alert">
              {error}
            </p>
          )}
        </div>

        {/* Navigation (if multiple receipts) */}
        {receipts.length > 1 && (
          <>
            <button
              onClick={handlePrevious}
              className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
