"use client"

import { useEffect, useRef, useState } from "react";
import { getCumulativeReport } from "@/api/reporting/reports";
import {
    CumulativeChart,
    CumulativeReport,
    CumulativeReportResponse,
    CumulativeTodoItem,
} from "../types";
import { buildReportLink } from "@/utils/resourceUtils";
import { notReadyMessage, shouldOpenTestsFirst } from "@/utils/cumulativeReport";
import { MixpanelTracking } from "@/services/mixpanel";
import { MIXPANEL_EVENT } from "@/constants/config";

// PDF of the same report, drawn by reporting. Opened through the launch route
// like every other report link, so the student is identified by token.
const REPORTS_PUBLIC_URL =
    process.env.NEXT_PUBLIC_AF_REPORTS_URL || "https://reports.avantifellows.org";
const PDF_LINK = buildReportLink(`${REPORTS_PUBLIC_URL}/reports/cumulative_report?format=pdf`);

/**
 * "My progress" tab: the student's last 2-3 big tests in one report. The data
 * and every sentence in it come from reporting (?format=json on the cumulative
 * report); this only lays it out.
 */
export default function ProgressReport({ onShowTests }: { onShowTests: () => void }) {
    const [data, setData] = useState<CumulativeReportResponse | null>(null);
    const [failed, setFailed] = useState(false);
    // Load once per mount; the latest handler is read when the answer arrives.
    const showTests = useRef(onShowTests);
    showTests.current = onShowTests;

    useEffect(() => {
        getCumulativeReport()
            .then((res) => {
                setData(res);
                if (shouldOpenTestsFirst(res, window.location.hash)) showTests.current();
            })
            .catch(() => setFailed(true));
        MixpanelTracking.getInstance().trackEvent(MIXPANEL_EVENT.REPORTS_PAGE_VIEW, { page: "progress" });
    }, []);

    if (failed) {
        return <Message>Sorry! There was an error loading your progress report.</Message>;
    }
    if (!data) return <ProgressSkeleton />;
    if (!data.has_report) {
        return <NotReady taken={data.tests_taken} needed={data.tests_needed} onShowTests={onShowTests} />;
    }
    return <ProgressReportView r={data.report} />;
}

function ProgressReportView({ r }: { r: CumulativeReport }) {
    const subtitle = [
        r.school,
        r.exam,
        r.grade ? `Grade ${r.grade}` : "",
        `your last ${r.num_tests} big tests`,
        r.months,
    ].filter(Boolean).join(" · ");

    return (
        <div className="px-4 pb-40 lg:px-0 lg:pb-0 text-ink">
            <h2 className="text-2xl font-bold lg:text-3xl">Your progress across big tests</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>

            <a
                href={PDF_LINK}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft"
            >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M10 3v10m0 0l-4-4m4 4l4-4M4 16h12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Download PDF
            </a>

            <ul className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                {r.tests.map((t) => (
                    <li key={t.label} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-6">
                        <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-primary sm:w-32">
                            {t.label}{t.date ? ` · ${t.date}` : ""}
                        </span>
                        <span className="text-sm font-semibold">{t.name}</span>
                    </li>
                ))}
            </ul>

            <nav aria-label="Parts of the report" className="mt-5 flex flex-wrap gap-2">
                <JumpLink href="#your-marks">1 · Your marks</JumpLink>
                <JumpLink href="#why-marks-changed">2 · Why marks changed</JumpLink>
                <JumpLink href="#what-to-do-next">3 · What to do next</JumpLink>
            </nav>

            <Part id="your-marks" tag="Part 1 of 3" title="Your marks">
                <p className="text-sm text-slate-600">
                    {r.paper_line} Right answer = <b className="text-ink">+4</b>, wrong answer ={" "}
                    <b className="text-ink">−1</b>, skipped = <b className="text-ink">0</b>.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
                    {r.charts.map((c) => <MarksChart key={c.name} chart={c} />)}
                </div>
            </Part>

            <Part id="why-marks-changed" tag="Part 2 of 3" title="Why your marks went up or down">
                <p className="text-sm text-slate-600">
                    Your marks depend on <b className="text-ink">two things</b>: how many questions you{" "}
                    <b className="text-ink">try</b>, and how many of those you get <b className="text-ink">right</b>.
                    Each bar is one test paper, split into right, wrong and skipped questions.
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                    <Key className="bg-primary">Right (+4)</Key>
                    <Key className="bg-orange-400">Wrong (−1)</Key>
                    <Key className="bg-slate-200">Skipped (0)</Key>
                </div>
                <div className="mt-2 divide-y divide-line">
                    {r.part2.map((s) => (
                        <div key={s.name} className="grid gap-3 py-4 md:grid-cols-[1fr_16rem] md:items-center">
                            <div>
                                <h4 className="text-sm font-semibold">{s.name}</h4>
                                <div className="mt-2 space-y-2">
                                    {s.rows.map((row) => (
                                        <div key={row.label} className="grid grid-cols-[3.5rem_1fr] items-center gap-2 text-xs">
                                            <span className="font-semibold">{row.label}</span>
                                            {row.missing ? (
                                                <span className="text-slate-500">Not in this test</span>
                                            ) : (
                                                <div>
                                                    <div className="flex h-3 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                                                        <div className="bg-primary" style={{ width: `${row.pr}%` }} />
                                                        <div className="bg-orange-400" style={{ width: `${row.pw}%` }} />
                                                    </div>
                                                    <p className="mt-1 text-slate-600">
                                                        Tried <b className="text-ink">{row.tried}</b> of {row.n} · Right{" "}
                                                        <b className="text-ink">{row.r}</b> · Wrong <b className="text-ink">{row.w}</b> ·
                                                        Skipped <b className="text-ink">{row.s}</b>
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <p className="rounded-lg bg-primary-soft px-3 py-2 text-sm">{s.comment}</p>
                        </div>
                    ))}
                </div>
            </Part>

            <section id="what-to-do-next" className="mt-5 scroll-mt-24 rounded-xl bg-ink px-5 py-5 text-white">
                <p className="text-xs font-bold uppercase tracking-wide text-primary-soft">What to do next</p>
                <p className="mt-1 text-sm text-slate-300">Based on your last {r.num_tests} tests added together.</p>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                    {r.todo.map((item) => <TodoLine key={item.subject} item={item} />)}
                </ol>
            </section>

            <Part
                id="chapters"
                tag="Part 3 of 3"
                title={r.show_all_chapters ? "Chapters in your tests" : "Important chapters"}
            >
                <p className="text-sm text-slate-600">
                    {r.show_all_chapters ? (
                        <>Every chapter from your {r.num_tests} tests, all {r.num_tests} tests added together.{" "}
                            <b className="text-ink">High</b> priority chapters are listed first.</>
                    ) : (
                        <>Your teachers marked these chapters as <b className="text-ink">High priority</b> for {r.exam}.
                            The tables show every question from these chapters in all {r.num_tests} tests, added together.</>
                    )}
                </p>
                {r.chapter_tables.map((t) => (
                    <div key={t.subject} className="mt-4">
                        <h4 className="mb-2 text-sm font-semibold">{t.subject}</h4>
                        <div className="overflow-x-auto rounded-lg border border-line">
                            <table className="w-full text-xs sm:text-sm">
                                <thead className="bg-surface text-xs text-slate-600">
                                    <tr>
                                        <th className="px-2 py-2 sm:px-3 text-left font-semibold">Chapter</th>
                                        {r.show_all_chapters && <th className="hidden px-2 py-2 sm:table-cell sm:px-3 text-left font-semibold">Priority</th>}
                                        <th className="px-1.5 py-2 sm:px-3 text-right font-semibold">Qs</th>
                                        <th className="px-1.5 py-2 sm:px-3 text-right font-semibold">Right</th>
                                        <th className="px-1.5 py-2 sm:px-3 text-right font-semibold">Wrong</th>
                                        <th className="px-1.5 py-2 sm:px-3 text-right font-semibold">Skip</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {t.rows.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="px-2 py-2 sm:px-3 text-slate-500">
                                                No High priority chapters from this subject in these tests.
                                            </td>
                                        </tr>
                                    ) : (
                                        <>
                                            {t.rows.map((c) => (
                                                <tr key={c.name}>
                                                    <td className="px-2 py-2 sm:px-3 hyphens-auto [overflow-wrap:anywhere]">
                                                        {c.name}
                                                        {/* On phones the Priority column is folded in under the name. */}
                                                        {r.show_all_chapters && c.priority && (
                                                            <span className="block text-[11px] text-slate-500 sm:hidden">{c.priority} priority</span>
                                                        )}
                                                    </td>
                                                    {r.show_all_chapters && <td className="hidden px-2 py-2 sm:table-cell sm:px-3">{c.priority || "—"}</td>}
                                                    <td className="px-1.5 py-2 sm:px-3 text-right">{c.q}</td>
                                                    <td className="px-1.5 py-2 sm:px-3 text-right">{c.r}</td>
                                                    <td className="px-1.5 py-2 sm:px-3 text-right">{c.w}</td>
                                                    <td className="px-1.5 py-2 sm:px-3 text-right">{c.s}</td>
                                                </tr>
                                            ))}
                                            <tr className="bg-primary-soft font-semibold">
                                                <td className="px-2 py-2 sm:px-3">Total</td>
                                                {r.show_all_chapters && <td className="hidden sm:table-cell" />}
                                                <td className="px-1.5 py-2 sm:px-3 text-right">{t.total.q}</td>
                                                <td className="px-1.5 py-2 sm:px-3 text-right">{t.total.r}</td>
                                                <td className="px-1.5 py-2 sm:px-3 text-right">{t.total.w}</td>
                                                <td className="px-1.5 py-2 sm:px-3 text-right">{t.total.s}</td>
                                            </tr>
                                        </>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ))}
            </Part>

            <p className="mt-4 text-xs text-slate-500">Source: Avanti Fellows test data · as of {r.as_of}</p>
        </div>
    );
}

function MarksChart({ chart }: { chart: CumulativeChart }) {
    const changeColour =
        chart.change_cls === "up" ? "text-primary" : chart.change_cls === "down" ? "text-orange-700" : "text-slate-600";
    return (
        <div className={`rounded-xl bg-white p-4 ${chart.total ? "border-2 border-ink col-span-full" : "border border-line"}`}>
            <div className="flex items-baseline justify-between">
                <h4 className="font-semibold">{chart.name}</h4>
                <span className="text-xs text-slate-500">out of {chart.out_of}</span>
            </div>
            <div className="mt-3 grid grid-flow-col auto-cols-fr gap-2">
                {chart.cols.map((col) => (
                    <div key={col.label} className="flex flex-col items-center">
                        <span className={`flex h-7 items-end font-bold ${col.last ? "text-lg" : "text-base"}`}>{col.marks ?? "—"}</span>
                        <div className="mt-1 flex h-24 w-full items-end overflow-hidden rounded-md bg-surface">
                            {col.marks !== null && (
                                <div
                                    className={`w-full ${col.last ? "bg-primary" : "bg-primary/40"}`}
                                    style={{ height: `${col.pct}%` }}
                                />
                            )}
                        </div>
                        <span className="mt-1 text-xs text-slate-600">{col.label}</span>
                    </div>
                ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-dashed border-line pt-2 text-xs">
                <span className="text-slate-600">{chart.change_from}</span>
                <b className={changeColour}>{chart.change_text}</b>
            </div>
        </div>
    );
}

// "Maths: try more questions. Start with Limits (all 4 skipped) and Functions (2 wrong)."
function TodoLine({ item }: { item: CumulativeTodoItem }) {
    return (
        <li>
            <b>{item.subject}: {item.title}</b>
            {item.note && <> {item.note}</>}
            {item.chapters.length > 0 && (
                <>
                    {" "}{item.verb}{" "}
                    {item.chapters.map((c, i) => (
                        <span key={c.name}>
                            {i > 0 && " and "}
                            <b>{c.name}</b>{c.detail && ` (${c.detail})`}
                        </span>
                    ))}
                    .
                </>
            )}
        </li>
    );
}

function Part({ id, tag, title, children }: { id: string; tag: string; title: string; children: React.ReactNode }) {
    return (
        <section id={id} className="mt-5 scroll-mt-24 rounded-xl border border-line bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-primary">{tag}</p>
            <h3 className="mt-1 text-xl font-semibold">{title}</h3>
            <div className="mt-2">{children}</div>
        </section>
    );
}

function JumpLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <a href={href} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-medium text-primary hover:border-primary">
            {children}
        </a>
    );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
    return (
        <span className="inline-flex items-center gap-1.5">
            <i className={`inline-block h-3 w-3 rounded-sm ${className}`} />
            {children}
        </span>
    );
}

function NotReady({ taken, needed, onShowTests }: { taken: number; needed: number; onShowTests: () => void }) {
    return (
        <div className="mx-4 rounded-xl border border-line bg-white p-6 text-ink lg:mx-0">
            <h2 className="text-xl font-semibold">Your progress report is not ready yet</h2>
            <p className="mt-2 text-sm text-slate-600">{notReadyMessage(taken, needed)}</p>
            <button
                type="button"
                onClick={onShowTests}
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
                See your tests
            </button>
        </div>
    );
}

function Message({ children }: { children: React.ReactNode }) {
    return (
        <div className="mt-20 flex items-center justify-center text-center mx-4 lg:mt-0 lg:mx-0 lg:justify-start lg:text-left lg:text-slate-500">
            {children}
        </div>
    );
}

function ProgressSkeleton() {
    return (
        <div className="mx-4 animate-pulse space-y-4 lg:mx-0" aria-label="Loading your progress report">
            <div className="h-8 w-2/3 rounded bg-gray-200" />
            <div className="h-4 w-1/2 rounded bg-gray-200" />
            <div className="h-28 rounded-xl bg-gray-200" />
            <div className="h-64 rounded-xl bg-gray-200" />
        </div>
    );
}
