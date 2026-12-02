"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { statusLabel, badgeClass } from "@/lib/applicationStatus";
import { filterAndSortApplicants, type DateOrder } from "@/lib/applicantFilters";

type Applicant = {
  id: string;
  seeker_id: string;
  status: string;
  resume_path: string | null;
  cover_letter_path: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  degree: string | null;
  country: string | null;
  authorized_to_work_ca: boolean | null;
  requires_sponsorship: boolean | null;
  skills: string[] | null;
  created_at: string;
  name: string;
};

const APPLICANT_COLUMNS =
  "id, seeker_id, status, resume_path, cover_letter_path, first_name, last_name, email, phone, degree, country, authorized_to_work_ca, requires_sponsorship, skills, created_at";

// Must match the database enum application_status exactly.
const STATUS_OPTIONS = ["Applied", "Under Review", "Interview", "Offered", "Rejected"];

const yesNo = (value: boolean) => (value ? "Yes" : "No");

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-zinc-500">{label}</dt>
      <dd className="min-w-0 break-words text-zinc-300">{children}</dd>
    </div>
  );
}

export default function ApplicantsModal({
  job,
  onClose,
}: {
  job: { id: string; title: string };
  onClose: () => void;
}) {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [dateOrder, setDateOrder] = useState<DateOrder>("newest");

  const shownApplicants = filterAndSortApplicants(applicants, statusFilter, dateOrder);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error: loadError } = await supabase
        .from("applications")
        .select(APPLICANT_COLUMNS)
        .eq("job_id", job.id)
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (loadError) {
        setError(loadError.message);
        setLoading(false);
        return;
      }

      const rows = (data ?? []) as Omit<Applicant, "name">[];
      const names: Record<string, string> = {};

      // Applications sent before the apply form collected a name have no first/last name,
      // so for those fall back to the name on the seeker's profile.
      const needProfileName = rows.filter((r) => !r.first_name && !r.last_name);
      if (needProfileName.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", needProfileName.map((r) => r.seeker_id));
        ((profiles ?? []) as { id: string; full_name: string | null }[]).forEach((p) => {
          if (p.full_name) names[p.id] = p.full_name;
        });
      }

      if (cancelled) return;
      setApplicants(
        rows.map((r) => ({
          ...r,
          name:
            `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() ||
            names[r.seeker_id] ||
            `Applicant ${r.seeker_id.slice(0, 8)}`,
        }))
      );
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [job.id]);

  async function updateApplicantStatus(applicant: Applicant, next: string) {
    if (next === applicant.status) return;
    setError("");
    const previous = applicants;

    // Show the new status right away, undo it if the database refuses.
    setApplicants((list) =>
      list.map((a) => (a.id === applicant.id ? { ...a, status: next } : a))
    );

    const { data, error: updateError } = await supabase
      .from("applications")
      .update({ status: next })
      .eq("id", applicant.id)
      .select("id");

    if (updateError || !data || data.length === 0) {
      setApplicants(previous);
      setError(
        updateError?.message ?? "Update was blocked (no permission to change this application)."
      );
    }
  }

  // Opens a private file (resume or cover letter) through a short-lived signed link.
  async function viewDocument(path: string, label: string) {
    setError("");
    const { data, error: urlError } = await supabase.storage
      .from("resumes")
      .createSignedUrl(path, 60);
    if (urlError || !data) {
      setError(urlError?.message ?? `Could not open the ${label}.`);
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-5">
      <button
        type="button"
        aria-label="Close applicants"
        tabIndex={-1}
        className="absolute inset-0 cursor-default bg-black/70"
        onClick={onClose}
      />
      <div className="relative max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Applicants</h2>
            <p className="mt-1 text-sm text-zinc-500">{job.title}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-zinc-400 hover:text-white"
          >
            Close
          </button>
        </div>

        {error && <p className="mt-4 text-sm text-red-400">Error: {error}</p>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {STATUS_OPTIONS.map((s) => (
              <label key={s} className="flex items-center gap-1.5 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={statusFilter.includes(s)}
                  onChange={() =>
                    setStatusFilter((prev) =>
                      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                    )
                  }
                />
                {s}
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-500">
            Sort by date
            <select
              value={dateOrder}
              onChange={(e) => setDateOrder(e.target.value as DateOrder)}
              className="rounded-md border border-white/10 bg-black px-2 py-1.5 text-xs text-white outline-none focus:border-white/30 [color-scheme:dark]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-zinc-500">
          <span>
            Showing {shownApplicants.length} of {applicants.length} applicants
          </span>
          {statusFilter.length > 0 && (
            <button
              onClick={() => setStatusFilter([])}
              className="rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="mt-6 space-y-3">
          {loading ? (
            <p className="text-zinc-500">Loading...</p>
          ) : applicants.length === 0 && !error ? (
            <p className="text-zinc-500">No applicants yet.</p>
          ) : shownApplicants.length === 0 && applicants.length > 0 ? (
            <p className="text-zinc-500">No applicants match the selected filters.</p>
          ) : (
            shownApplicants.map((a) => (
              <div key={a.id} className="rounded-xl border border-white/5 bg-black p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{a.name}</p>
                    <p className="text-xs text-zinc-500">
                      Applied {new Date(a.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${badgeClass(
                      a.status
                    )}`}
                  >
                    {statusLabel(a.status)}
                  </span>
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                  {a.email && (
                    <Detail label="Email">
                      <a
                        href={`mailto:${a.email}`}
                        className="underline underline-offset-2 hover:text-white"
                      >
                        {a.email}
                      </a>
                    </Detail>
                  )}
                  {a.phone && <Detail label="Phone">{a.phone}</Detail>}
                  {a.degree && <Detail label="Degree">{a.degree}</Detail>}
                  {a.country && <Detail label="Country">{a.country}</Detail>}
                  {a.authorized_to_work_ca !== null && (
                    <Detail label="Authorized to work in Canada">
                      {yesNo(a.authorized_to_work_ca)}
                    </Detail>
                  )}
                  {a.requires_sponsorship !== null && (
                    <Detail label="Needs sponsorship">{yesNo(a.requires_sponsorship)}</Detail>
                  )}
                </dl>
                {a.skills && a.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-zinc-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.resume_path ? (
                      <button
                        onClick={() => viewDocument(a.resume_path as string, "resume")}
                        className="rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200"
                      >
                        View resume
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-600">No resume</span>
                    )}
                    {a.cover_letter_path ? (
                      <button
                        onClick={() =>
                          viewDocument(a.cover_letter_path as string, "cover letter")
                        }
                        className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                      >
                        View cover letter
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-600">No cover letter</span>
                    )}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-500">
                    Change status
                    <select
                      value={a.status}
                      onChange={(e) => updateApplicantStatus(a, e.target.value)}
                      className="rounded-md border border-white/10 bg-black px-2 py-1.5 text-xs text-white outline-none focus:border-white/30 [color-scheme:dark]"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}