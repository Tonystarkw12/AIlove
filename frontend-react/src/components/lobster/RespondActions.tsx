interface RespondActionsProps {
  onRespond: (response: 'approved' | 'rejected') => void;
}

// Approve/decline pair shown for recommended chats awaiting the owner's response
export function RespondActions({ onRespond }: RespondActionsProps) {
  return (
    <div className="mt-4 flex gap-3">
      <button
        onClick={() => onRespond('approved')}
        className="flex-1 bg-[#4ECDC4] hover:bg-[#3dbdb5] text-white font-bold py-3 rounded-xl"
      >
        ✓ 批准认识
      </button>
      <button
        onClick={() => onRespond('rejected')}
        className="flex-1 bg-gray-600 hover:bg-gray-500 text-white font-bold py-3 rounded-xl"
      >
        ✗ 暂不考虑
      </button>
    </div>
  );
}
