import { CITIES } from "@/lib/cities";

type Base = { name: string; label: string; hint?: string; required?: boolean; optional?: string };
const Label = ({ name, label, optional }: Base) => (
  <label className="label" htmlFor={name}>{label}{optional && <span className="font-normal text-ink-3"> ({optional})</span>}</label>
);

export function TextField({ type = "text", value, max = 200, placeholder, list, ...b }: Base & {
  type?: string; value?: string | number | null; max?: number; placeholder?: string; list?: string;
}) {
  return (
    <div>
      <Label {...b} />
      <input id={b.name} name={b.name} type={type} defaultValue={value ?? ""} className="field" required={b.required} maxLength={type === "url" ? 500 : max}
        placeholder={placeholder} list={list} aria-describedby={b.hint ? `${b.name}-hint` : undefined}
        {...(type === "url" ? { pattern: "https?://.+", title: "https://" } : {})} />
      {b.hint && <p id={`${b.name}-hint`} className="hint">{b.hint}</p>}
    </div>
  );
}

export function TextArea({ value, max = 700, rows = 4, placeholder, ...b }: Base & { value?: string | null; max?: number; rows?: number; placeholder?: string }) {
  return (
    <div>
      <Label {...b} />
      <textarea id={b.name} name={b.name} defaultValue={value ?? ""} className="field" required={b.required} maxLength={max} rows={rows}
        placeholder={placeholder} aria-describedby={b.hint ? `${b.name}-hint` : undefined} />
      {b.hint && <p id={`${b.name}-hint`} className="hint">{b.hint}</p>}
    </div>
  );
}

export function SelectField({ value, children, empty, ...b }: Base & { value?: string | null; children: React.ReactNode; empty?: string }) {
  return (
    <div>
      <Label {...b} />
      <select id={b.name} name={b.name} defaultValue={value ?? ""} className="field" required={b.required}>
        {empty !== undefined && <option value="">{empty}</option>}
        {children}
      </select>
      {b.hint && <p className="hint">{b.hint}</p>}
    </div>
  );
}

export const CityList = () => <datalist id="cities">{CITIES.map((c) => <option key={c} value={c} />)}</datalist>;

export function Check({ name, label, hint, on, value }: { name: string; label: string; hint?: string; on?: boolean; value?: string }) {
  return (
    <label className="flex items-start gap-2.5">
      <input type="checkbox" name={name} value={value ?? "1"} defaultChecked={on} className="mt-1 size-4.5 shrink-0 accent-accent" />
      <span>{label}{hint && <span className="hint block mt-0">{hint}</span>}</span>
    </label>
  );
}
