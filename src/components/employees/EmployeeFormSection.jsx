/**
 * Section heading inside the Add / Edit employee forms (spans both columns).
 */
export default function EmployeeFormSection({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3 border-t border-slate-200 pt-5 md:col-span-2">
      {Icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cm-blue-50 text-cm-blue-600">
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {description && <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>}
      </div>
    </div>
  );
}
