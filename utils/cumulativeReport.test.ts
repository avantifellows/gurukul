import { describe, expect, it } from 'vitest';
import { initialReportsTab, isProgressTabEnabled, notReadyMessage, shouldOpenTestsFirst } from './cumulativeReport';

describe('isProgressTabEnabled', () => {
    it('is on only when the program config sets showCumulativeReport', () => {
        expect(isProgressTabEnabled({ showCumulativeReport: true })).toBe(true);
        expect(isProgressTabEnabled({ showCumulativeReport: false })).toBe(false);
        expect(isProgressTabEnabled({})).toBe(false);
    });
});

describe('initialReportsTab', () => {
    it('opens My progress unless the link asks for the tests', () => {
        expect(initialReportsTab('')).toBe('progress');
        expect(initialReportsTab(undefined)).toBe('progress');
        expect(initialReportsTab('#progress')).toBe('progress');
        expect(initialReportsTab('#tests')).toBe('tests');
        expect(initialReportsTab('#other')).toBe('progress');
    });
});

describe("shouldOpenTestsFirst", () => {
    const none = { has_report: false as const, tests_taken: 0, tests_needed: 2 };
    it("hands over to My tests when no big test counts yet", () => {
        expect(shouldOpenTestsFirst(none, "")).toBe(true);
    });
    it("stays when the link asked for the progress tab", () => {
        expect(shouldOpenTestsFirst(none, "#progress")).toBe(false);
    });
    it("stays once at least one big test counts", () => {
        expect(shouldOpenTestsFirst({ ...none, tests_taken: 1 }, "")).toBe(false);
    });
});

describe("notReadyMessage", () => {
    it("does not say 'next big test' when none counts yet", () => {
        expect(notReadyMessage(0, 2)).toBe("It needs at least 2 big tests for JEE or NEET (like AIAT). It will appear here once you have taken them.");
    });
    it("says how many more are needed", () => {
        expect(notReadyMessage(1, 2)).toBe("It needs at least 2 big tests (like AIAT). You have taken 1 so far, so 1 more to go.");
    });
});
