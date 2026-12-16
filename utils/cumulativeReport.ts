import { CumulativeReportResponse, GroupConfig } from "@/app/types";

export type ReportsTab = "progress" | "tests";

/**
 * Whether the Reports page shows its two tabs, "My progress" (the cumulative
 * report across the student's last big tests) and "My tests" (one report per
 * test). Physical and blended programs only for now: a program turns it on
 * with `showCumulativeReport` in its Gurukul config. Everyone else sees the
 * plain list of tests, as before.
 */
export const isProgressTabEnabled = (config: Pick<GroupConfig, "showCumulativeReport">): boolean =>
    config.showCumulativeReport === true;

/**
 * The tab to open first. "My progress" unless the link asks for the tests
 * (`/reports#tests`), so a shared link can land on either.
 */
export const initialReportsTab = (hash: string | undefined): ReportsTab =>
    hash?.replace(/^#/, "") === "tests" ? "tests" : "progress";

/**
 * Whether "My progress" should hand over to "My tests" as soon as it loads: the
 * student has no big test the report can use yet (none taken, or only ones in a
 * stream it never picks, like CLAT), so there is nothing to show but a message.
 * Not when the link asked for the progress tab itself (`/reports#progress`).
 */
export const shouldOpenTestsFirst = (data: CumulativeReportResponse, hash: string | undefined): boolean =>
    !data.has_report && data.tests_taken === 0 && hash?.replace(/^#/, "") !== "progress";

/** The "not ready yet" sentence for a student with `taken` of the `needed` big tests. */
export const notReadyMessage = (taken: number, needed: number): string => {
    const tests = (n: number) => `${n} big ${n === 1 ? "test" : "tests"}`;
    if (taken <= 0) {
        return `It needs at least ${tests(needed)} for JEE or NEET (like AIAT). It will appear here once you have taken them.`;
    }
    const more = Math.max(needed - taken, 1);
    return `It needs at least ${tests(needed)} (like AIAT). You have taken ${taken} so far, so ${more} more to go.`;
};
