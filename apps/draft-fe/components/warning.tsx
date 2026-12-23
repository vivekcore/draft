interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  isDangerous?: boolean;
}

const Warning = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  isDangerous = true,
}: ConfirmationDialogProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/10 backdrop-blur-sm"
        onClick={onCancel}
        role="presentation"
      />

      {/* Dialog */}
      <div className="relative mx-4 max-w-sm rounded-2xl border border-[#454238] bg-[#201f1b] p-6 text-[#f4f0e8] shadow-2xl shadow-black/40">
        {/* Title */}
        <h2
          className={`mb-2 text-xl font-bold ${isDangerous ? 'text-[#e58b7d]' : 'text-[#f4f0e8]'}`}
        >
          {title}
        </h2>

        {/* Message */}
        <p className="mb-6 text-sm leading-relaxed text-[#aaa497]">{message}</p>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="rounded-xl border border-[#454238] px-4 py-2 font-medium text-[#c4c0b7] transition-colors hover:bg-[#292721] focus:outline-none focus:ring-2 focus:ring-[#827d72] focus:ring-offset-2 focus:ring-offset-[#201f1b]"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md font-medium text-white transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
              isDangerous
                ? 'bg-[#c95f54] hover:bg-[#de7165] focus:ring-[#e58b7d]'
                : 'bg-[#dfc76a] text-[#171613] hover:bg-[#ecd981] focus:ring-[#dfc76a]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Warning;
