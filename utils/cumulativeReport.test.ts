import { describe, expect, it } from 'vitest';
import { initialReportsTab, isProgressTabEnabled } from './cumulativeReport';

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
