"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useScore } from "@/context/ScoreContext";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { fetchExternalJobs, SAMPLE_JOBS, formatSalary, WORKPLACE_LABELS } from "@/lib/jobs";
import type { Job } from "@/types";

// A normal job plus a match score from 0 to 100
type ScoredJob = Job & { matchScore: number };

// Scores a job by checking how many of the user's skills appear in its title or description.
// Example: 3 of 6 skills found = 50
function computeMatchScore(job: Job, skills: string[]): number {
  // No skills means nothing to compare, so the score is 0
  if (skills.length === 0) return 0;

  // Combine title and description into one lowercase string for easy searching
  const haystack = `${job.title} ${job.description}`.toLowerCase();

  // Count how many skills show up in that text
  const matched = skills.filter((s) => haystack.includes(s.toLowerCase())).length;

  // Convert to a percentage
  return Math.round((matched / skills.length) * 100);
}

// Builds a search query for the external jobs API from the user's resume data
function deriveSearchQuery(data: ReturnType<typeof useScore>["data"]): string {
  // Fall back to a default query if there is no resume data
  if (!data) return "software engineer";

  // Use the most recent job from the resume to get a job title
  const experience = data.structured_resume?.experience as Record<string, unknown>[];
  const topTitle =
    Array.isArray(experience) && experience.length > 0
      ? String(experience[0].title || experience[0].role || experience[0].position || "")
      : "";

  // Take the first 3 skills and join them into a string
  const topSkills = (data.structured_resume?.skills ?? []).slice(0, 3).join(" ");

  // Combine title and skills, or use the default if both are empty
  return [topTitle, topSkills].filter(Boolean).join(" ").trim() || "software engineer";
}

// Small pill that shows the match percentage.
// Higher scores get brighter styling.
function MatchBadge({ score }: { score: number }) {
  const color =
    score >= 60
      ? "border-white/20 text-white bg-white/10" // strong match
      : score >= 30
        ? "border-white/10 text-zinc-300 bg-white/[0.04]" // medium match
        : "border-white/[0.06] text-zinc-600 bg-transparent"; // weak match
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight tabular-nums ${color}`}>
      {score}% match
    </span>
  );
}

export default function JobMatchesTab() {
  // Parsed resume data from the shared context
  const { data } = useScore();

  // Component state
  const [jobs, setJobs] = useState<ScoredJob[]>([]); // top matched jobs to display
  const [loading, setLoading] = useState(false); // true while fetching
  const [fetchError, setFetchError] = useState(""); // error message, empty if none
  const [fetched, setFetched] = useState(false); // makes sure we only fetch once

  // Runs when resume data becomes available
  useEffect(() => {
    // Skip if there is no data yet or we already fetched
    if (!data || fetched) return;

    setFetched(true);
    setLoading(true);
    setFetchError("");

    // Merge skills from the structured resume and the analysis, removing duplicates
    const allSkills = Array.from(
      new Set([...(data.structured_resume?.skills ?? []), ...(data.analysis?.skills ?? [])].map((s) => String(s)))
    );
    const query = deriveSearchQuery(data);

    // Async function wrapped so useEffect itself stays synchronous
    void (async () => {
      try {
        // Score the built-in sample jobs
        const scoredSample: ScoredJob[] = SAMPLE_JOBS.map((job) => ({
          ...job,
          matchScore: computeMatchScore(job, allSkills),
        }));

        // Fetch jobs from the external API and score them too
        const external = await fetchExternalJobs(query, "");
        const scoredExternal: ScoredJob[] = (external ?? []).map((job) => ({
          ...job,
          matchScore: computeMatchScore(job, allSkills),
        }));

        // Merge both lists, sort best match first, and keep the top 6
        const combined = [...scoredSample, ...scoredExternal]
          .sort((a, b) => b.matchScore - a.matchScore)
          .slice(0, 6);

        setJobs(combined);
      } catch {
        setFetchError("Could not load job matches.");
      } finally {
        // Stop the loading spinner whether it worked or not
        setLoading(false);
      }
    })();
  }, [data, fetched]);

  // Render nothing if no resume has been analyzed yet
  if (!data) return null;

  // Loading state: show a spinner
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
        <p className="text-sm tracking-tight text-zinc-500">Finding matching jobs…</p>
      </div>
    );
  }

  // Error state: show the error message
  if (fetchError) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-6 py-8 text-center">
        <p className="text-sm tracking-tight text-zinc-500">{fetchError}</p>
      </div>
    );
  }

  // Recompute the skill list for display in the header
  // (the one inside useEffect is not in scope here)
  const allSkills = Array.from(
    new Set([...(data.structured_resume?.skills ?? []), ...(data.analysis?.skills ?? [])].map((s) => String(s)))
  );

  return (
    <div className="grid gap-4" style={{ animation: "fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both" }}>
      {/* Header card: explains how matches are calculated */}
      <div className="relative rounded-2xl border border-white/[0.08] p-1">
        <GlowingEffect spread={40} glow proximity={64} inactiveZone={0.01} borderWidth={3} disabled={false} />
        <div className="relative rounded-xl border border-white/5 bg-black px-6 py-5">
          <h3 className="text-sm font-semibold tracking-tight text-white">Recommended for You</h3>
          <p className="mt-1 text-xs tracking-tight text-zinc-500">
            Based on{" "}
            <span className="text-zinc-300">{allSkills.length} skill{allSkills.length !== 1 ? "s" : ""}</span> and
            experience parsed from your resume. Jobs are ranked by{" "}
            <span className="text-zinc-300">keyword overlap</span>: how many of your skills appear in each job&apos;s title and description.
          </p>

          {/* Show up to 8 skill tags, plus a "+N more" tag if there are extra */}
          {allSkills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {allSkills.slice(0, 8).map((s) => (
                <span
                  key={s}
                  className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs tracking-tight text-zinc-400"
                >
                  {s}
                </span>
              ))}
              {allSkills.length > 8 && (
                <span className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs tracking-tight text-zinc-500">
                  +{allSkills.length - 8} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Job cards: show an empty message or a grid of results */}
      {jobs.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-6 py-12 text-center">
          <p className="text-sm tracking-tight text-zinc-500">No job matches found. Try uploading a more detailed resume.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {jobs.map((job, i) => (
            <div
              key={job.id}
              className="relative rounded-2xl border border-white/[0.08] p-1"
              // Stagger the fade-in so each card appears slightly after the previous one
              style={{ animation: `fade-up 0.4s cubic-bezier(0.16,1,0.3,1) ${0.05 + i * 0.07}s both` }}
            >
              <GlowingEffect spread={30} glow proximity={48} inactiveZone={0.01} borderWidth={2} disabled={false} />
              <div className="relative flex h-full flex-col rounded-xl border border-white/5 bg-black p-5">
                {/* Top row: title, company, location, and match badge */}
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold tracking-tight text-white">{job.title}</h4>
                    <p className="mt-0.5 text-xs tracking-tight text-zinc-500">{job.company} · {job.location}</p>
                  </div>
                  <MatchBadge score={job.matchScore} />
                </div>

                {/* Short description, cut off after 2 lines */}
                <p className="mb-4 line-clamp-2 flex-1 text-xs leading-relaxed tracking-tight text-zinc-500">
                  {job.description}
                </p>

                {/* Bottom row: workplace type, salary, and action link */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md border border-white/[0.06] bg-white/[0.02] px-2 py-0.5 text-[10px] tracking-tight text-zinc-500">
                      {WORKPLACE_LABELS[job.workplace_type]}
                    </span>
                    {/* Only show salary if both min and max exist */}
                    {job.salary_min !== undefined && job.salary_max !== undefined && (
                      <span className="text-[10px] tracking-tight text-zinc-600">
                        {formatSalary(job.salary_min, job.salary_max)}
                      </span>
                    )}
                  </div>

                  {/* External jobs link to the employer. Sample jobs link to our own job page. */}
                  {job.apply_url ? (
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium tracking-tight text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                    >
                      Apply →
                    </a>
                  ) : (
                    <Link
                      href="/find-jobs"
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium tracking-tight text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                    >
                      View →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Link to the full job listing page */}
      <div className="text-center">
        <Link
          href="/find-jobs"
          className="text-xs tracking-tight text-zinc-500 transition-colors hover:text-white"
        >
          Browse all jobs →
        </Link>
      </div>
    </div>
  );
}
