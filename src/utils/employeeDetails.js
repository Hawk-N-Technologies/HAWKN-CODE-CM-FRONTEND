/**
 * State, bank details and date limits shared by the HR "Add / Edit employee"
 * form and Admin "People Management". Same rules as the backend
 * (validations/employee.validation.js); the backend checks again.
 */

export const BANK_ACCOUNT_TYPES = ["Savings", "Current", "Salary"];

// Form keys = API keys
export const EMPLOYEE_DETAIL_FIELDS = [
  "state",
  "bankAccountHolderName",
  "bankAccountNumber",
  "bankName",
  "bankIfscCode",
  "bankBranch",
  "bankAccountType",
];

export const EMPTY_EMPLOYEE_DETAILS = Object.fromEntries(
  EMPLOYEE_DETAIL_FIELDS.map((field) => [field, ""]),
);

const REQUIRED_LABEL = {
  state: "State",
  bankAccountHolderName: "Account holder name",
  bankAccountNumber: "Account number",
  bankName: "Bank name",
  bankIfscCode: "IFSC code",
  bankAccountType: "Account type",
};

/**
 * One field → error message ("" when fine).
 * required: adding an employee (every field except the branch is needed);
 * when editing, empty is allowed but a filled value must be valid.
 */
export function validateEmployeeDetail(field, rawValue, { required }) {
  const value = String(rawValue ?? "").trim();

  if (!value) {
    return required && REQUIRED_LABEL[field] ? `${REQUIRED_LABEL[field]} is required.` : "";
  }

  switch (field) {
    case "state":
      return value.length > 100 ? "State must be at most 100 characters." : "";
    case "bankAccountHolderName":
      if (value.length < 2) return "Account holder name must be at least 2 characters.";
      if (value.length > 150) return "Account holder name must be at most 150 characters.";
      return /^[a-zA-Z\s.'-]+$/.test(value)
        ? ""
        : "Use letters, spaces, dots, apostrophes and hyphens only.";
    case "bankAccountNumber":
      return /^\d{9,18}$/.test(value) ? "" : "Account number must contain 9 to 18 digits.";
    case "bankName":
      if (value.length < 2) return "Bank name must be at least 2 characters.";
      return value.length > 150 ? "Bank name must be at most 150 characters." : "";
    case "bankIfscCode":
      return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.toUpperCase())
        ? ""
        : "Enter a valid 11-character IFSC code (e.g. SBIN0001234).";
    case "bankBranch":
      return value.length > 150 ? "Branch name must be at most 150 characters." : "";
    case "bankAccountType":
      return BANK_ACCOUNT_TYPES.includes(value) ? "" : "Choose an account type.";
    default:
      return "";
  }
}

// What the user types → what the field keeps (IFSC in capitals, digits only)
export function normalizeEmployeeDetail(field, value) {
  if (field === "bankIfscCode") return String(value).toUpperCase().replace(/\s/g, "");
  if (field === "bankAccountNumber") return String(value).replace(/\D/g, "");
  return value;
}

// "XXXXXXXX1234" — only the last 4 digits of an account / Aadhaar number
export function maskNumber(value) {
  const digits = String(value ?? "");
  return digits.length > 4 ? `•••• ${digits.slice(-4)}` : digits;
}

// "YYYY-MM-DD" of today (+/- years), local calendar
function localDate(yearsFromNow = 0) {
  const now = new Date();
  // new Date() rolls 29 Feb over to 1 Mar in a non-leap year
  const date = new Date(now.getFullYear() + yearsFromNow, now.getMonth(), now.getDate());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Whole years between a "YYYY-MM-DD" date and today (e.g. age from date of birth)
export function yearsSince(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const now = new Date();
  let years = now.getFullYear() - year;
  if (now.getMonth() < month || (now.getMonth() === month && now.getDate() < day)) years -= 1;
  return years;
}

// Date pickers: birth dates up to today, joining dates up to a year ahead
export const DATE_OF_BIRTH_LIMITS = { min: "1940-01-01", max: localDate() };
export const DATE_OF_JOINING_LIMITS = { min: "1990-01-01", max: localDate(1) };
