import { GroupConfig } from "@/app/types";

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
