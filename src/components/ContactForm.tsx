import { useCallback, useId, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAccess } from "../lib/access";
import { useLoad } from "../hooks/useLoad";
import {
  COMPANY_STATUSES,
  LOGISTICS_STATUSES,
  LOGISTICS_TYPES,
  METHODS,
  errorMessage,
  loadEvents,
  loadPeople,
  ownerName,
  type Contact,
  type Kind,
} from "../lib/data";
import { ErrorNote } from "./ui/States";

const inputClass =
  "w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-primary outline-none bg-white";

interface Props {
  kind: Kind;
  /** The record to edit. Leave out to add a new one. */
  item?: Contact;
  defaults?: { event_id?: number; type?: string };
  onSaved: () => void;
}

/** The one form used to add and edit companies and logistics. */
export const ContactForm = ({ kind, item, defaults, onSaved }: Props) => {
  const { season, userId, isAdmin } = useAccess();
  const id = useId();
  const isCompany = kind === "companies";
  const statuses = isCompany ? COMPANY_STATUSES : LOGISTICS_STATUSES;
  const [form, setForm] = useState({
    name: item?.name ?? "",
    event_id: String(item ? (item.event_id ?? "") : (defaults?.event_id ?? "")),
    type: item?.type ?? defaults?.type ?? "hotel",
    status: item ? (item.status ?? "pending") : isCompany ? "contacted" : "pending",
    contact_method: item ? (item.contact_method ?? "") : "email",
    contact: item?.contact ?? "",
    assigned_user_id: item ? (item.assigned_user_id ?? "") : userId,
    notes: item?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const load = useCallback(
    () => Promise.all([loadEvents(season.id), loadPeople(season.id)]),
    [season.id],
  );
  const { data, error: loadError } = useLoad(load);
  const [events, people] = data ?? [[], []];
  const assignable = people.filter((p) => !p.disabled);
  const ownerMissing =
    form.assigned_user_id && !assignable.some((p) => p.user_id === form.assigned_user_id);

  const field = (key: keyof typeof form) => ({
    id: `${id}-${key}`,
    className: inputClass,
    value: form[key],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const label = (key: keyof typeof form, text: string) => (
    <label htmlFor={`${id}-${key}`} className="block text-sm font-medium text-gray-700 mb-1">
      {text}
    </label>
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return setError("Enter a name.");
    setSaving(true);
    setError(undefined);
    const row = {
      name,
      event_id: form.event_id ? Number(form.event_id) : null,
      status: form.status,
      contact_method: form.contact_method || null,
      contact: form.contact.trim() || null,
      assigned_user_id: form.assigned_user_id || null,
      notes: form.notes.trim() || null,
      ...(isCompany ? {} : { type: form.type }),
    };
    const { data, error } = item
      ? await supabase.from(kind).update(row).eq("id", item.id).select("id")
      : await supabase.from(kind).insert({ ...row, season_id: season.id }).select("id");
    setSaving(false);
    if (error) return setError(errorMessage(error));
    if (!data?.length)
      return setError("Nothing was saved. You may no longer have access to this record.");
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <ErrorNote>{error ?? loadError}</ErrorNote>
      <div>
        {label("name", isCompany ? "Company Name" : "Resource Name")}
        <input type="text" required maxLength={200} {...field("name")} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {!isCompany && (
          <div>
            {label("type", "Type")}
            <select {...field("type")}>
              {LOGISTICS_TYPES.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        )}
        <div>
          {label("event_id", "Event")}
          <select {...field("event_id")} disabled={!data}>
            <option value="">No event</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>
        </div>
        <div>
          {label("status", "Status")}
          <select {...field("status")}>
            {statuses.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div>
          {label("contact_method", "Contact Method")}
          <select {...field("contact_method")}>
            <option value="">Not contacted yet</option>
            {METHODS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        {(item || isAdmin) && (
          <div>
            {label("assigned_user_id", "Assigned To")}
            <select {...field("assigned_user_id")} disabled={!data}>
              <option value="">Unassigned</option>
              {ownerMissing && item && (
                <option value={form.assigned_user_id}>{ownerName(item)}</option>
              )}
              {assignable.map((p) => (
                <option key={p.user_id} value={p.user_id}>{p.full_name || p.email}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div>
        {label("contact", "Contact Details (Phone/Email)")}
        <input type="text" maxLength={300} placeholder="e.g. Manager Name - 0612345678" {...field("contact")} />
      </div>
      <div>
        {label("notes", "Notes")}
        <textarea maxLength={5000} {...field("notes")} className={`${inputClass} min-h-[100px]`} />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {saving ? <Loader2 className="animate-spin" /> : <><Save size={18} /> Save</>}
      </button>
    </form>
  );
};
