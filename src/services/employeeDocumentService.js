/**
 * Employee documents (PAN card, Aadhaar card, bank passbook, passport photo).
 * Uploaded with the Add / Edit employee forms (multipart); opened through
 * this link, which sends the login cookie because it's on the same site.
 */

// Form field → label, accepted files, help text
export const EMPLOYEE_DOCUMENTS = [
  {
    key: "panCard",
    label: "PAN card",
    accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
    hint: "PDF, JPG, JPEG or PNG · up to 5 MB",
  },
  {
    key: "aadhaarCard",
    label: "Aadhaar card",
    accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
    hint: "PDF, JPG, JPEG or PNG · up to 5 MB",
  },
  {
    key: "bankPassbook",
    label: "Bank passbook photo",
    accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
    hint: "PDF, JPG, JPEG or PNG · up to 5 MB",
  },
  {
    key: "passportPhoto",
    label: "Passport size photo",
    accept: ".jpg,.jpeg,.png,image/jpeg,image/png",
    hint: "JPG, JPEG or PNG · up to 5 MB",
  },
];

export const MAX_DOCUMENT_SIZE_MB = 5;

// Opens in a new tab (PDF / image)
export function getEmployeeDocumentUrl(documentUuid) {
  return `/api/employees/documents/${documentUuid}`;
}

/**
 * Builds the multipart body for the Add / Edit employee forms.
 * keepEmpty: send "" for empty values (editing: "" clears a field);
 * otherwise empty values are left out (adding).
 */
export function buildEmployeeFormData(payload, files = {}, { keepEmpty = false } = {}) {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined) return;
    if (value === null || value === "") {
      if (keepEmpty) formData.append(key, "");
      return;
    }
    formData.append(key, String(value));
  });

  EMPLOYEE_DOCUMENTS.forEach(({ key }) => {
    if (files[key]) formData.append(key, files[key]);
  });

  return formData;
}

// Backend field errors [{ field, message }] → { field: message }
export function getServerFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};

  return list.reduce((result, item) => {
    if (item?.field && !result[item.field]) result[item.field] = item.message;
    return result;
  }, {});
}
