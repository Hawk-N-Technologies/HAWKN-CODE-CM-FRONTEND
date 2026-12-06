import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * Date picker that looks like <Input>, with a calendar pop-up:
 * month + year dropdowns (quick for birth dates), today highlighted,
 * dates outside min / max disabled, full keyboard support.
 *
 * value / min / max: "YYYY-MM-DD" (or "")
 * onChange receives an input-like event: { target: { name, value } }, so it
 * plugs into the same handlers as <Input onChange>.
 */

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const POPOVER_HEIGHT = 380;

const pad = (number) => String(number).padStart(2, "0");

// Local calendar dates only (no time zones): { year, month (0-11), day }
function parseDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
  return date.month >= 0 && date.month < 12 && date.day >= 1 && date.day <= daysInMonth(date.year, date.month)
    ? date
    : null;
}

const toValue = ({ year, month, day }) => `${year}-${pad(month + 1)}-${pad(day)}`;
const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();

function todayValue() {
  const now = new Date();
  return toValue({ year: now.getFullYear(), month: now.getMonth(), day: now.getDate() });
}

// Move a date by whole days (keyboard navigation)
function addDays(value, amount) {
  const { year, month, day } = parseDate(value);
  const date = new Date(year, month, day + amount);
  return toValue({ year: date.getFullYear(), month: date.getMonth(), day: date.getDate() });
}

// Same day in another month, clamped (31 Jan + 1 month → 28/29 Feb)
function addMonths(value, amount) {
  const { year, month, day } = parseDate(value);
  const target = new Date(year, month + amount, 1);
  const lastDay = daysInMonth(target.getFullYear(), target.getMonth());
  return toValue({ year: target.getFullYear(), month: target.getMonth(), day: Math.min(day, lastDay) });
}

// "1998-08-12" → "12 Aug 1998"
function formatDisplayDate(value) {
  const date = parseDate(value);
  if (!date) return "";
  return `${pad(date.day)} ${MONTHS[date.month].slice(0, 3)} ${date.year}`;
}

function DatePicker({
  label,
  id,
  name,
  value = "",
  onChange,
  min,
  max,
  placeholder = "Select a date",
  error,
  helperText,
  required = false,
  disabled = false,
  containerClassName = "",
}) {
  const autoId = useId();
  const inputId = id || name || autoId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;
  const dialogId = `${inputId}-calendar`;

  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const gridRef = useRef(null);
  // Move focus to the active day only when the calendar was opened or is
  // used with the keyboard — not while the month / year dropdowns are used
  const focusDayRef = useRef(false);

  const today = todayValue();
  const selected = parseDate(value) ? value : "";

  const minValue = parseDate(min) ? min : "";
  const maxValue = parseDate(max) ? max : "";
  const isOutOfRange = (dateValue) =>
    Boolean((minValue && dateValue < minValue) || (maxValue && dateValue > maxValue));

  // Clamp a date into [min, max]
  const clamp = (dateValue) => {
    if (minValue && dateValue < minValue) return minValue;
    if (maxValue && dateValue > maxValue) return maxValue;
    return dateValue;
  };

  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  // The day that has keyboard focus inside the calendar
  const [activeDate, setActiveDate] = useState(() => clamp(selected || today));
  const active = parseDate(activeDate) || parseDate(today);

  const minYear = parseDate(minValue)?.year ?? 1950;
  const maxYear = parseDate(maxValue)?.year ?? new Date().getFullYear() + 5;
  const years = useMemo(() => {
    const list = [];
    for (let year = maxYear; year >= minYear; year -= 1) list.push(year);
    return list;
  }, [minYear, maxYear]);

  const emit = (nextValue) => onChange?.({ target: { name, value: nextValue } });

  const open = () => {
    if (disabled) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < POPOVER_HEIGHT && rect.top > spaceBelow);
    }
    setActiveDate(clamp(selected || today));
    focusDayRef.current = true;
    setIsOpen(true);
  };

  const close = (focusTrigger = true) => {
    setIsOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  };

  const choose = (dateValue) => {
    if (isOutOfRange(dateValue)) return;
    emit(dateValue);
    close();
  };

  // Close on outside click; Escape closes only the calendar (caught before
  // the surrounding modal's own Escape handler, wherever focus is)
  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleEscape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape, true);
    };
  }, [isOpen]);

  // Keep the focused day focused as it moves
  useEffect(() => {
    if (!isOpen || !focusDayRef.current) return;
    const button = gridRef.current?.querySelector(`[data-date="${activeDate}"]`);
    button?.focus({ preventScroll: true });
  }, [isOpen, activeDate]);

  // Keep the pop-up in view when it opens (e.g. near the bottom of a form)
  useEffect(() => {
    if (isOpen) popoverRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen]);

  const moveActive = (nextValue, { focusDay = false } = {}) => {
    focusDayRef.current = focusDay;
    setActiveDate(clamp(nextValue));
  };

  const handleGridKeyDown = (event) => {
    const keys = {
      ArrowLeft: () => addDays(activeDate, -1),
      ArrowRight: () => addDays(activeDate, 1),
      ArrowUp: () => addDays(activeDate, -7),
      ArrowDown: () => addDays(activeDate, 7),
      PageUp: () => addMonths(activeDate, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(activeDate, event.shiftKey ? 12 : 1),
      Home: () => addDays(activeDate, -new Date(active.year, active.month, active.day).getDay()),
      End: () => addDays(activeDate, 6 - new Date(active.year, active.month, active.day).getDay()),
    };

    if (keys[event.key]) {
      event.preventDefault();
      moveActive(keys[event.key](), { focusDay: true });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(activeDate);
    }
  };

  const changeMonth = (amount) => moveActive(addMonths(activeDate, amount));

  const setMonthYear = (year, month) => {
    const day = Math.min(active.day, daysInMonth(year, month));
    moveActive(toValue({ year, month, day }));
  };

  // Calendar cells: blanks before the 1st, then the days of the month
  const firstWeekday = new Date(active.year, active.month, 1).getDay();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth(active.year, active.month) }, (_, index) =>
      toValue({ year: active.year, month: active.month, day: index + 1 }),
    ),
  ];

  const firstOfMonth = toValue({ year: active.year, month: active.month, day: 1 });
  const lastOfMonth = toValue({ year: active.year, month: active.month, day: daysInMonth(active.year, active.month) });
  const canGoBack = !minValue || firstOfMonth > minValue;
  const canGoForward = !maxValue || lastOfMonth < maxValue;
  const canPickToday = !isOutOfRange(today);

  const navButton =
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-cm-navy-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-focus/30 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";
  const smallSelect =
    "h-8 min-w-0 cursor-pointer rounded-lg border border-cm-border bg-white px-2 text-sm font-semibold text-cm-navy-950 transition hover:border-cm-focus/50 focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/20";

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-cm-text">
          {label}
          {required && (
            <span className="ml-0.5 text-cm-danger-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          disabled={disabled}
          onClick={() => (isOpen ? close() : open())}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && !isOpen) {
              event.preventDefault();
              open();
            }
          }}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? dialogId : undefined}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={[
            "flex h-10 w-full items-center gap-2.5 rounded-cm-md border bg-white pl-3 text-left text-sm",
            selected ? "pr-10" : "pr-3",
            "transition-colors duration-150",
            "focus:outline-none focus:ring-2 focus:ring-cm-focus/30 focus:border-cm-focus",
            "disabled:cursor-not-allowed disabled:bg-cm-bg disabled:text-cm-text-muted",
            error ? "border-cm-danger-600" : isOpen ? "border-cm-focus ring-2 ring-cm-focus/30" : "border-cm-border hover:border-cm-focus/50",
          ].join(" ")}
        >
          <CalendarDays
            className={`h-4 w-4 shrink-0 ${selected ? "text-cm-blue-600" : "text-cm-text-muted"}`}
            aria-hidden="true"
          />
          <span className={`min-w-0 flex-1 truncate ${selected ? "font-medium text-cm-text" : "text-cm-text-muted"}`}>
            {selected ? formatDisplayDate(selected) : placeholder}
          </span>
        </button>

        {selected && !disabled && (
          <button
            type="button"
            onClick={() => {
              emit("");
              triggerRef.current?.focus();
            }}
            aria-label={`Clear ${label || "date"}`}
            title="Clear"
            className="absolute inset-y-0 right-0 flex items-center rounded-r-cm-md px-3 text-cm-text-muted transition hover:text-cm-danger-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-cm-focus"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          ref={popoverRef}
          id={dialogId}
          role="dialog"
          aria-modal="false"
          aria-label={`Choose ${label || "a date"}`}
          className={[
            "absolute left-0 z-30 w-[19.5rem] max-w-[calc(100vw-3rem)]",
            "rounded-2xl border border-slate-200 bg-white p-3",
            "shadow-[0_18px_45px_rgba(15,23,42,0.16)]",
            openUpward ? "bottom-full mb-2" : "top-full mt-2",
          ].join(" ")}
        >
          {/* Month / year */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              disabled={!canGoBack}
              aria-label="Previous month"
              className={navButton}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <select
                aria-label="Month"
                value={active.month}
                onChange={(event) => setMonthYear(active.year, Number(event.target.value))}
                className={`${smallSelect} flex-1`}
              >
                {MONTHS.map((monthName, index) => {
                  const monthStart = toValue({ year: active.year, month: index, day: 1 });
                  const monthEnd = toValue({ year: active.year, month: index, day: daysInMonth(active.year, index) });
                  const unavailable = (maxValue && monthStart > maxValue) || (minValue && monthEnd < minValue);
                  return (
                    <option key={monthName} value={index} disabled={Boolean(unavailable)}>
                      {monthName}
                    </option>
                  );
                })}
              </select>

              <select
                aria-label="Year"
                value={active.year}
                onChange={(event) => setMonthYear(Number(event.target.value), active.month)}
                className={`${smallSelect} w-[5.25rem]`}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              disabled={!canGoForward}
              aria-label="Next month"
              className={navButton}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Days */}
          <div className="mt-3 grid grid-cols-7 gap-1 text-center" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday} className="py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                {weekday}
              </span>
            ))}
          </div>

          <div
            ref={gridRef}
            role="grid"
            aria-label={`${MONTHS[active.month]} ${active.year}`}
            onKeyDown={handleGridKeyDown}
            className="mt-1 grid grid-cols-7 gap-1"
          >
            {cells.map((dateValue, index) => {
              if (!dateValue) return <span key={`blank-${index}`} aria-hidden="true" />;

              const isSelected = dateValue === selected;
              const isToday = dateValue === today;
              const isUnavailable = isOutOfRange(dateValue);
              const isActive = dateValue === activeDate;

              return (
                <button
                  key={dateValue}
                  type="button"
                  role="gridcell"
                  data-date={dateValue}
                  tabIndex={isActive ? 0 : -1}
                  disabled={isUnavailable}
                  aria-selected={isSelected}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={formatDisplayDate(dateValue)}
                  onClick={() => choose(dateValue)}
                  className={[
                    "flex h-9 w-full items-center justify-center rounded-lg text-sm tabular-nums transition",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-focus/40",
                    isSelected
                      ? "bg-cm-navy-950 font-semibold text-white shadow-sm"
                      : isUnavailable
                        ? "cursor-not-allowed text-slate-300"
                        : isToday
                          ? "font-semibold text-cm-blue-600 ring-1 ring-inset ring-cm-blue-500/40 hover:bg-cm-blue-50"
                          : "text-slate-700 hover:bg-slate-100",
                  ].join(" ")}
                >
                  {Number(dateValue.slice(8))}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                emit("");
                close();
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-cm-danger-600"
            >
              Clear
            </button>
            {canPickToday && (
              <button
                type="button"
                onClick={() => choose(today)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-cm-blue-600 transition hover:bg-cm-blue-50"
              >
                Today
              </button>
            )}
          </div>
        </div>
      )}

      {error ? (
        <p id={errorId} className="text-sm text-cm-danger-600">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-sm text-cm-text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export default DatePicker;
