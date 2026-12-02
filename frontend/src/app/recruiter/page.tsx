"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import ApplicantsModal from "@/components/ApplicantsModal"; 
import { supabase } from "@/lib/supabase";
import { validatePosting, todayString, type PostingErrors } from "@/lib/postingValidation";
import { postingTab } from "@/lib/postingVisibility";

type JobRow = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  workplace_type: string | null;
  description: string | null;
  deadline: string | null;
  status: "open" | "closed";
  archived_at: string | null;
  created_at: string;
  applications: { count: number }[];
};

const WORKPLACE_OPTIONS = [
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "in_person", label: "In person" },
];

const emptyForm = {
  title: "",
  company: "",
  location: "",
  workplace_type: "",
  description: "",
  deadline: "",
};

const inputClass =
  "w-full rounded-lg border border-white/10 bg-black px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-white/30 [color-scheme:dark]";

export default function RecruiterDashboardPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  const [selectedJob, setSelectedJob] = useState<JobRow | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<PostingErrors>({});
  const [saving, setSaving] = useState(false);

  const router = useRouter();
    const [tab, setTab] = useState<"active" | "closed" | "archived">("active");

  const activeJobs = jobs.filter((j) => postingTab(j) === "active");
  const closedJobs = jobs.filter((j) => postingTab(j) === "closed");
  const archivedJobs = jobs.filter((j) => postingTab(j) === "archived");
  const visibleJobs =
    tab === "active" ? activeJobs : tab === "closed" ? closedJobs : archivedJobs;

  const loadJobs = useCallback(async (uid: string) => {
    const { data, error } = await supabase
      .from("jobs")
      .select(
         "id, title, company, location, workplace_type, description, deadline, status, archived_at, created_at, applications(count)"
      )
      .eq("posted_by", uid)
      .order("created_at", { ascending: false });

    if (error) setError(error.message);
    else {
      setError("");
      setJobs((data as unknown as JobRow[]) ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    async function init() {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;
      if (!user) {
        router.push("/login");
        return;
      }
      if (user.user_metadata?.role !== "recruiter") {
        router.push("/");
        return;
      }
      setUserId(user.id);
      await loadJobs(user.id);
    }
    init().catch((err) => {
      setError(err instanceof Error ? err.message : "Could not load your postings.");
      setLoading(false);
    });
  }, [router, loadJobs]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSelectedJob(null);
        setShowCreate(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function updateField(field: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setFieldErrors({});
    setShowCreate(true);
  }

  function openEdit(job: JobRow) {
    setEditingId(job.id);
    setForm({
      title: job.title,
      company: job.company ?? "",
      location: job.location ?? "",
      workplace_type: job.workplace_type ?? "",
      description: job.description ?? "",
      deadline: job.deadline ? new Date(job.deadline).toLocaleDateString("en-CA") : "",
    });
    setFormError("");
    setFieldErrors({});
    setShowCreate(true);
  }

  async function saveJob() {
    setFormError("");

  const errors = validatePosting(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    if (!userId) return;

    const values = {
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      workplace_type: form.workplace_type,
      description: form.description.trim(),
      deadline: form.deadline
        ? new Date(`${form.deadline}T23:59:59`).toISOString()
        : null,
    };

    setSaving(true);
    if (editingId) {
      const { data, error } = await supabase
        .from("jobs")
        .update(values)
        .eq("id", editingId)
        .select("id");
      setSaving(false);
      if (error) {
        setFormError(error.message);
        return;
      }
      if (!data || data.length === 0) {
        setFormError("Update was blocked (no permission to edit this job).");
        return;
      }
    } else {
      const { error } = await supabase
        .from("jobs")
        .insert({ ...values, posted_by: userId });
      setSaving(false);
      if (error) {
        setFormError(error.message);
        return;
      }
    }

    setShowCreate(false);
    setEditingId(null);
    setForm(emptyForm);
    await loadJobs(userId);
  }

  async function toggleStatus(job: JobRow) {
    if (!userId) return;
    if (job.status === "open" && !window.confirm("Close this posting? Job seekers will no longer be able to apply to it.")) return;
    setError("");
    const next = job.status === "open" ? "closed" : "open";
    const { data, error } = await supabase
      .from("jobs")
      .update({ status: next })
      .eq("id", job.id)
      .select("id");
    if (error) {
      setError(error.message);
      return;
    }
    if (!data || data.length === 0) {
      setError("Update was blocked (no permission to change this job).");
      return;
    }
    await loadJobs(userId);
  }
   async function setArchived(job: JobRow, archive: boolean) {
    if (!userId) return;
    if (archive && !window.confirm("Archive this posting? It will be hidden from job seekers. You can restore it later, and the applicant history is kept.")) return;
    setError("");
    const { data, error } = await supabase
      .from("jobs")
      .update({ archived_at: archive ? new Date().toISOString() : null })
      .eq("id", job.id)
      .select("id");
    if (error) {
      setError(error.message);
      return;
    }
    if (!data || data.length === 0) {
      setError("Update was blocked (no permission to change this job).");
      return;
    }
    await loadJobs(userId);
  }
  
  return (
    <main className="relative min-h-screen bg-black text-white">
      <Navbar />
      <div className="mx-auto max-w-5xl px-5 pt-28">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Postings</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Your job postings and how many people applied to each.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-black transition-colors hover:bg-zinc-200"
          >
            Create posting
          </button>
        </div>
                <div className="mt-8 flex gap-2">
          {(
            [
              ["active", "Active", activeJobs.length],
              ["closed", "Closed", closedJobs.length],
              ["archived", "Archived", archivedJobs.length],
            ] as const
          ).map(([key, label, count]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === key
                  ? "border-white/30 bg-white/10 text-white"
                  : "border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>
        <div className="mt-8 rounded-2xl border border-white/[0.08] p-1">
          <div className="overflow-x-auto rounded-xl border border-white/5 bg-black">
            {loading ? (
              <p className="p-8 text-zinc-500">Loading...</p>
            ) : error && jobs.length === 0 ? (
              <p className="p-8 text-red-400">Error: {error}</p>
            ) : jobs.length === 0 ? (
              <p className="p-8 text-zinc-500">You have no postings yet.</p>
            ) : (
              <>
                {error && <p className="p-4 text-sm text-red-400">Error: {error}</p>}
                <table className="w-full text-left text-sm">
                  <thead className="text-zinc-500">
                    <tr>
                      <th className="p-4 font-medium">Title</th>
                      <th className="p-4 font-medium">Location</th>
                      <th className="p-4 font-medium">Posted</th>
                      <th className="p-4 font-medium">Status</th>
                      <th className="p-4 font-medium">Applicants</th>
                                            {tab === "archived" && (
                        <th className="p-4 font-medium">Archived on</th>
                      )}
                      <th className="p-4 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleJobs.map((job) => (
                      <tr key={job.id} className="border-t border-white/5">
                        <td className="p-4">{job.title}</td>
                        <td className="p-4 text-zinc-400">{job.location ?? "-"}</td>
                        <td className="p-4 text-zinc-400">
                          {new Date(job.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              job.status === "open"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-zinc-500/20 text-zinc-400"
                            }`}
                          >
                            {job.status === "open" ? "Open" : "Closed"}
                          </span>
                        </td>
                        <td className="p-4">{job.applications?.[0]?.count ?? 0}</td>
                                                {tab === "archived" && (
                          <td className="p-4 text-zinc-400">
                            {job.archived_at
                              ? new Date(job.archived_at).toLocaleDateString()
                              : "-"}
                          </td>
                        )}
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setSelectedJob(job)}
                              className="rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
                            >
                              View applicants
                            </button>
                            <button
                              onClick={() => openEdit(job)}
                              className="rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => toggleStatus(job)}
                              className="rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
                            >
                              {job.status === "open" ? "Close" : "Reopen"}
                            </button>
                              <button
                              onClick={() => setArchived(job, !job.archived_at)}
                              className="rounded-md border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
                            >
                              {job.archived_at ? "Restore" : "Archive"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                                {visibleJobs.length === 0 && (
                  <p className="p-8 text-zinc-500">No {tab} postings.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
 
      {showCreate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-5">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight">
                  {editingId ? "Edit posting" : "Create posting"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {editingId
                    ? "Update the details of this posting."
                    : "Job seekers will be able to find and apply to it."}
                </p>
              </div>
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-md px-2 py-1 text-sm text-zinc-400 hover:text-white"
              >
                Close
              </button>
            </div>
 
            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="posting-title" className="mb-1 block text-xs text-zinc-400">Title *</label>
                <input
                  id="posting-title"
                  className={inputClass}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  placeholder="e.g. TEST Frontend Developer"
                />
                {fieldErrors.title && <p className="mt-1 text-xs text-red-400">{fieldErrors.title}</p>}
              </div>
              <div>
                <label htmlFor="posting-company" className="mb-1 block text-xs text-zinc-400">Company *</label>
                <input
                  id="posting-company"
                  className={inputClass}
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                />
                {fieldErrors.company && <p className="mt-1 text-xs text-red-400">{fieldErrors.company}</p>}
              </div>
              <div>
                <label htmlFor="posting-location" className="mb-1 block text-xs text-zinc-400">Location *</label>
                <input
                  id="posting-location"
                  className={inputClass}
                  value={form.location}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Montreal, QC"
                />
                {fieldErrors.location && <p className="mt-1 text-xs text-red-400">{fieldErrors.location}</p>}
              </div>
              <div>
                <label htmlFor="posting-workplace-type" className="mb-1 block text-xs text-zinc-400">Job type *</label>
                <select
                  id="posting-workplace-type"
                  className={inputClass}
                  value={form.workplace_type}
                  onChange={(e) => updateField("workplace_type", e.target.value)}
                >
                  <option value="">Select...</option>
                  {WORKPLACE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.workplace_type && <p className="mt-1 text-xs text-red-400">{fieldErrors.workplace_type}</p>}
              </div>
              <div>
                <label htmlFor="posting-description" className="mb-1 block text-xs text-zinc-400">Description *</label>
                <textarea
                  id="posting-description"
                  className={inputClass}
                  rows={5}
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Responsibilities, requirements..."
                />
                {fieldErrors.description && <p className="mt-1 text-xs text-red-400">{fieldErrors.description}</p>}
              </div>
              <div>
                <label htmlFor="posting-deadline" className="mb-1 block text-xs text-zinc-400">
                  Application deadline (optional)
                </label>
                <input
                  id="posting-deadline"
                  type="date"
                  min={todayString()}
                  className={inputClass}
                  value={form.deadline}
                  onChange={(e) => updateField("deadline", e.target.value)}
                />
                {fieldErrors.deadline && <p className="mt-1 text-xs text-red-400">{fieldErrors.deadline}</p>}
              </div>
            </div>
 
            {formError && <p className="mt-4 text-sm text-red-400">{formError}</p>}
 
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-white/10 px-4 py-2 text-sm text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={saveJob}
                disabled={saving}
                className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-60"
              >
                {saving ? "Saving..." : editingId ? "Save changes" : "Publish"}
              </button>
            </div>
          </div>
        </div>
      )}
 
      {selectedJob && (
        <ApplicantsModal job={selectedJob} onClose={() => setSelectedJob(null)} />
      )}
    </main>
  );
}