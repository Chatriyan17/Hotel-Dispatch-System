import React, { useState, useEffect } from "react";
import { Icon, ICON, categoryStyle } from "../icons";

interface NewRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddRequest: (
    room: string,
    type: string,
    isCritical: boolean,
    details?: string[],
  ) => void;
}

const COMMON_REQUESTS = [
  "Food & Drinks",
  "Supplies",
  "In-room Activity",
  "Pickups",
];

const SUB_OPTIONS: Record<string, string[]> = {
  Supplies: [
    "Towels",
    "Soap",
    "Shampoo",
    "Toilet Paper",
    "Toothbrush",
    "Bottled Water",
  ],
  "Food & Drinks": [
    "Burger",
    "Pasta",
    "Salad",
    "Soda",
    "Coffee",
    "Tea",
    "Dessert",
  ],
  "In-room Activity": [
    "Housekeeping",
    "Turn-down Service",
    "Maintenance",
    "Luggage Assistance",
  ],
  Pickups: ["Food Tray", "Laundry Bag", "Empty Glasses", "Trash"],
};

const POPULAR_ROOMS = ["105", "402", "801", "803", "1102", "1203"];

export default function NewRequestModal({
  isOpen,
  onClose,
  onAddRequest,
}: NewRequestModalProps) {
  const [room, setRoom] = useState("");
  const [type, setType] = useState("");
  const [selectedDetails, setSelectedDetails] = useState<string[]>([]);
  const [isCritical, setIsCritical] = useState(false);
  const [error, setError] = useState("");

  // Clear details if type changes
  useEffect(() => {
    setSelectedDetails([]);
  }, [type]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room.trim() || room.trim().length < 3) {
      setError("Please provide a valid Room Number (e.g. 101, 1102).");
      return;
    }
    if (!type.trim()) {
      setError("Please enter or select a Request Type.");
      return;
    }

    // Format room and trigger creation
    onAddRequest(
      room.trim(),
      type.trim(),
      isCritical,
      selectedDetails.length > 0 ? selectedDetails : undefined,
    );

    // Reset state and close
    setRoom("");
    setType("");
    setSelectedDetails([]);
    setIsCritical(false);
    setError("");
    onClose();
  };

  const handleSelectPredefinedType = (selectedType: string) => {
    setType(selectedType);
  };

  const toggleDetail = (detail: string) => {
    setSelectedDetails((prev) =>
      prev.includes(detail)
        ? prev.filter((d) => d !== detail)
        : [...prev, detail],
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-fade-in"
      id="new-request-modal"
    >
      <div className="w-full max-w-md rounded-2xl bg-m3-surface-container-high p-6 shadow-2xl border border-m3-outline-variant/30 relative transition-colors duration-250">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-m3-outline-variant/30 pb-3">
          <h3 className="font-sans text-base font-extrabold text-m3-on-surface tracking-tight">
            Create Request
          </h3>
          <button
            onClick={onClose}
            className="state-overlay rounded-full p-2 text-m3-on-surface-variant hover:text-m3-on-surface hover:bg-m3-surface-container-highest transition-all cursor-pointer"
          >
            <Icon name="cross" size={ICON.md} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-input bg-red-500/10 p-3 border border-red-500/20 text-xs font-bold text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Room Number Input */}
          <div>
            <label className="block text-xs font-black text-m3-on-surface-variant uppercase tracking-wider mb-2">
              Room Number
            </label>
            <input
              type="text"
              pattern="^[0-9A-Za-z]{3,4}$"
              placeholder="e.g. 801, 1102, 105"
              value={room}
              onChange={(e) => {
                setRoom(e.target.value);
                setError("");
              }}
              className="w-full h-11 px-4 rounded-input bg-m3-surface border border-m3-outline-variant/70 text-xs text-m3-on-surface placeholder-m3-on-surface-variant focus:border-m3-primary focus:outline-hidden transition-all font-sans font-bold"
              maxLength={4}
            />

            {/* Quick Room selections */}
            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR_ROOMS.map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setRoom(r)}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition-all cursor-pointer ${
                    room === r
                      ? "bg-m3-primary text-m3-on-primary border-m3-primary"
                      : "bg-m3-surface text-m3-on-surface-variant border-m3-outline-variant/40 hover:bg-m3-surface-container-highest"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Request Type Input */}
          <div>
            <label className="block text-xs font-black text-m3-on-surface-variant uppercase tracking-wider mb-2">
              Request Type / Item
            </label>
            <input
              type="text"
              placeholder="Enter item delivery description..."
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setError("");
              }}
              className="w-full h-11 px-4 rounded-input bg-m3-surface border border-m3-outline-variant/70 text-xs text-m3-on-surface placeholder-m3-on-surface-variant focus:border-m3-primary focus:outline-hidden transition-all font-sans font-bold"
              maxLength={40}
            />

            {/* Common requests matrix */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {COMMON_REQUESTS.map((reqItem) => {
                const reqIcon = categoryStyle(reqItem).icon;
                return (
                  <button
                    type="button"
                    key={reqItem}
                    onClick={() => handleSelectPredefinedType(reqItem)}
                    className={`flex items-center gap-2 text-left rounded-button p-2 px-3 text-xs font-bold border transition-all truncate hover:shadow-xs cursor-pointer ${
                      type === reqItem
                        ? "bg-m3-primary-container border-m3-primary/30 text-m3-on-primary-container"
                        : "bg-m3-surface border-m3-outline-variant/40 text-m3-on-surface-variant hover:bg-m3-surface-container-highest"
                    }`}
                  >
                    <Icon name={reqIcon} size={ICON.xs} className="shrink-0" />
                    <span className="truncate">{reqItem}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub-options based on type */}
            {SUB_OPTIONS[type] && (
              <div className="mt-4 pt-3 border-t border-m3-outline-variant/20">
                <label className="block text-xs font-black text-m3-on-surface-variant uppercase tracking-wider mb-2">
                  Select Details (Optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {SUB_OPTIONS[type].map((opt) => {
                    const isSelected = selectedDetails.includes(opt);
                    return (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => toggleDetail(opt)}
                        className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-m3-primary text-m3-on-primary border-m3-primary"
                            : "bg-m3-surface text-m3-on-surface-variant border-m3-outline-variant/40 hover:bg-m3-surface-container-highest"
                        }`}
                      >
                        {isSelected && <Icon name="check" size={ICON.xs} />}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Critical Flag */}
          <div className="flex items-center justify-between rounded-card-sm bg-red-500/10 border border-red-500/20 p-4">
            <div className="flex items-start gap-3">
              <Icon
                name="shield-exclamation"
                className="text-red-500 dark:text-red-400 shrink-0 mt-1"
                size={ICON.sm}
              />
              <div>
                <span className="block text-xs font-black text-red-700 dark:text-red-300 uppercase tracking-wide">
                  Critical Escalation
                </span>
                <span className="block text-[10px] text-red-600 dark:text-red-400 font-bold mt-1">
                  Flags request in bright red. Prioritizes in dispatcher alert.
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              id="critical-checkbox"
              checked={isCritical}
              onChange={(e) => setIsCritical(e.target.checked)}
              className="h-5 w-5 rounded-md border-red-500/30 text-red-500 focus:ring-red-500 accent-red-500 cursor-pointer"
            />
          </div>

          {/* Footer Submit Buttons */}
          <div className="pt-4 border-t border-m3-outline-variant/30 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="state-overlay h-10 px-5 rounded-full border border-m3-outline-variant text-xs font-black tracking-wider text-m3-on-surface hover:bg-m3-surface-container-highest transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="state-overlay h-10 px-6 rounded-full bg-m3-primary text-xs font-black tracking-wider text-m3-on-primary transition-colors shadow-xs hover:shadow-md cursor-pointer"
            >
              Confirm Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}