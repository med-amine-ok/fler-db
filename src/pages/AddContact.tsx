import { useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import { clsx } from "clsx";
import { ContactForm } from "../components/ContactForm";
import { useAccess } from "../lib/access";
import type { Kind } from "../lib/data";

/** Adds a company or a logistics item. Without `kind`, the person chooses. */
export const AddContact = ({ kind: fixedKind }: { kind?: Kind }) => {
  const navigate = useNavigate();
  const { eventId } = useParams();
  const [params] = useSearchParams();
  const { key } = useLocation();
  const { season, canWrite } = useAccess();
  const [chosen, setChosen] = useState<Kind>("companies");
  const kind = fixedKind ?? chosen;
  const event = Number(eventId ?? params.get("event")) || undefined;

  // Return to where the person came from, or to a sensible list.
  const back = () =>
    key !== "default"
      ? navigate(-1)
      : navigate(kind === "logistics" ? "/teams/logistics" : "/database", { replace: true });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button onClick={back} className="flex items-center gap-2 min-h-11 text-gray-500 hover:text-text transition-colors">
        <ArrowLeft size={18} /> Back
      </button>

      <div className="glass-card p-4 md:p-8">
        <h1 className="text-2xl font-bold mb-6">
          {kind === "companies" ? "Add New Company" : "Add New Resource"}
        </h1>
        {!canWrite ? (
          <p className="text-gray-600 flex items-center gap-2">
            <Lock size={16} /> {season.name} is read-only, so nothing can be added to it.
          </p>
        ) : (
          <>
            {!fixedKind && (
              <div className="flex gap-1 p-1.5 bg-gray-100 rounded-xl mb-6">
                {(["companies", "logistics"] as const).map((k) => (
                  <button
                    key={k}
                    aria-pressed={kind === k}
                    onClick={() => setChosen(k)}
                    className={clsx(
                      "flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all",
                      kind === k ? "bg-white text-text shadow-sm" : "text-gray-600 hover:text-text",
                    )}
                  >
                    {k === "companies" ? "Company" : "Logistics"}
                  </button>
                ))}
              </div>
            )}
            <ContactForm
              key={kind}
              kind={kind}
              defaults={{ event_id: event, type: params.get("type") ?? undefined }}
              onSaved={back}
            />
          </>
        )}
      </div>
    </div>
  );
};
