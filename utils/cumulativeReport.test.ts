import { describe, expect, it } from 'vitest';
import { showCumulativeReportCard } from './cumulativeReport';

describe('showCumulativeReportCard', () => {
    it('follows reporting when it says whether a cumulative report exists', () => {
        expect(showCumulativeReportCard({ reports: [{}, {}, {}], has_cumulative_report: false })).toBe(false);
        expect(showCumulativeReportCard({ reports: [{}, {}], has_cumulative_report: true })).toBe(true);
    });

    it('falls back to 2 or more reports when reporting does not send the flag', () => {
        expect(showCumulativeReportCard({ reports: [{}, {}] })).toBe(true);
        expect(showCumulativeReportCard({ reports: [{}] })).toBe(false);
        expect(showCumulativeReportCard({})).toBe(false);
    });
});
