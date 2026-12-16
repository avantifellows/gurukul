"use server"

import { api } from "@/services/url";
import getFetchConfig from "../fetchConfig";
import { requireSession } from "@/api/auth/requireSession";
import { CumulativeReportResponse } from "@/app/types";

/**
 * Returns the signed-in user's own reports.
 *
 * The user id comes from the verified session, not the caller, so this action
 * cannot be used to read another user's reports by id. The parameter is ignored
 * and kept only so existing callers still type-check.
 */
export async function getReports(_userId?: string) {
    const { userId } = await requireSession();
    const apiKey = process.env.AF_REPORTS_DB_API_KEY;
    const url = `${api.reports.baseUrl}${api.reports.student_reports}${userId}?format=json`;

    try {
        const response = await fetch(url, getFetchConfig(apiKey!));

        if (!response.ok) {
            throw new Error(`Error fetching reports: ${response.statusText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        throw error;
    }
}

/**
 * The signed-in user's cumulative report (their last big tests together), as
 * data for the Reports page "My progress" tab. Like getReports, the user id
 * comes from the verified session only.
 */
export async function getCumulativeReport(): Promise<CumulativeReportResponse> {
    const { userId } = await requireSession();
    const apiKey = process.env.AF_REPORTS_DB_API_KEY;
    const url = `${api.reports.baseUrl}${api.reports.cumulative_report}${encodeURIComponent(userId)}?format=json`;

    // Not cached: a new test should show up as soon as reporting has it, and a
    // bad answer (see below) must not stick around for the cache's 5 minutes.
    const { next: _cache, ...config } = getFetchConfig(apiKey!);
    const response = await fetch(url, { ...config, cache: "no-store" });
    if (!response.ok) {
        throw new Error(`Error fetching cumulative report: ${response.statusText}`);
    }
    // A reporting build without ?format=json answers 200 with the HTML page.
    if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error("Cumulative report did not come back as JSON; is reporting up to date?");
    }
    return response.json();
}
