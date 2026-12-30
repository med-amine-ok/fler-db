import { useId, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAccess } from "../lib/access";
import { EVENT_STATUSES, errorMessage, type EventRow } from "../lib/data";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { ErrorNote } from "./ui/States";

interface Props {
  item?: EventRow;
  onClose: () => void;
  onSaved: () => void;
}

/** Admin only. Render it when it should be open. */
export const EventFormModal = ({ item, onClose, onSaved }: Props) => {
  const { season } = useAccess();
  const id = useId();
  const [form, setForm] = useState({
    name: item?.name ?? "",
    status: item?.status ?? "planned",
    event_date: item?.event_date ?? "",
    description: item?.description ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Enter a name.");
    setSaving(true);
    const row = {
      name: form.name.trim(),
      status: form.status,
      event_date: form.event_date || null,
      description: form.description.trim() || null,
    };
    const { data, error } = item
      ? await supabase.from("events").update(row).eq("id", item.id).select("id")
      : await supabase.from("events").insert({ ...row, season_id: season.id }).select("id");
    setSaving(false);
    if (error) return setError(errorMessage(error));
    if (!data?.length) return setError("Nothing was saved.");
    onSaved();
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title={item ? "Edit Event" : `Add Event to ${season.name}`}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <Input label="Name" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor={`${id}-status`} className="text-sm font-semibold text-gray-700 ml-1">Status</label>
            <select
              id={`${id}-status`}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}
            >
              {EVENT_STATUSES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <Input label="Date" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-description`} className="text-sm font-semibold text-gray-700 ml-1">Description</label>
          <textarea
            id={`${id}-description`}
            maxLength={3000}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 min-h-[100px]"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <Button type="submit" fullWidth disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
      </form>
    </Modal>
  );
};
