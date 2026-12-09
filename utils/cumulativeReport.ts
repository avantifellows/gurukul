/**
 * Whether the Reports page should offer the cumulative report card.
 *
 * Reporting's listing says so in `has_cumulative_report`, computed by the same
 * test pick as the report itself (2+ big tests like AIAT in the student's
 * stream). Without it, a student with only CA or half-syllabus reports would
 * see the card and land on reporting's "you don't have one yet" page.
 *
 * Older reporting builds don't send the field; then fall back to "2 or more
 * reports", so the two repos can deploy in either order.
 */
export const showCumulativeReportCard = (data: {
    reports?: unknown[];
    has_cumulative_report?: boolean;
}): boolean => {
    if (typeof data.has_cumulative_report === "boolean") return data.has_cumulative_report;
    return (data.reports?.length ?? 0) >= 2;
};
