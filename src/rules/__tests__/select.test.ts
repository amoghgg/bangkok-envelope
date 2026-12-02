import { describe, expect, it } from 'vitest';
import { selectRules } from '../select';

const ids = (rs: { id: string }[]) => rs.map((r) => r.id).sort();

describe('selectRules', () => {
  it('small regime condo in ย.10: no MR33 rules, has the soi rules', () => {
    const { active } = selectRules('ย.10', 'small', 'condo', {});
    const got = ids(active);
    expect(got).toContain('R-55-cl41');
    expect(got).toContain('R-55-cl44');
    expect(got).toContain('BMA-52-1');
    expect(got).toContain('R-SMALL-SIDE');
    expect(got).toContain('Z10-FAR');
    expect(got).not.toContain('R-33-road');
    expect(got).not.toContain('R-33-cl4');
    expect(got).not.toContain('R-33-roof');
    expect(got).not.toContain('Z10-USE-OFFICE');
    expect(got).not.toContain('Z10-USE-HOTEL');
  });

  it('large regime adds the MR33 rules and drops the small-regime side distance', () => {
    const got = ids(selectRules('ย.10', 'large', 'condo', {}).active);
    for (const id of ['R-33-road', 'R-33-onward', 'R-33-strip', 'R-33-cl3', 'R-33-cl4', 'R-33-cl6', 'R-33-roof', 'R-33-2021']) {
      expect(got).toContain(id);
    }
    expect(got).not.toContain('R-SMALL-SIDE');
  });

  it('use conditions follow the use', () => {
    expect(ids(selectRules('ย.10', 'large', 'office', {}).active)).toContain('Z10-USE-OFFICE');
    expect(ids(selectRules('ย.10', 'small', 'hotel', {}).active)).toContain('Z10-USE-HOTEL');
    expect(ids(selectRules('ย.10', 'large', 'office', {}).active)).not.toContain('BMA-52-1');
  });

  it('a rule switched off moves to the off list; it is not silently dropped', () => {
    const { active, off } = selectRules('ย.10', 'large', 'condo', { 'R-33-road': false });
    expect(ids(active)).not.toContain('R-33-road');
    expect(ids(off)).toEqual(['R-33-road']);
  });

  it('a missing key in active means on', () => {
    const { off } = selectRules('ย.10', 'large', 'condo', {});
    expect(off).toEqual([]);
  });

  it('zone rules do not apply in another zone', () => {
    const got = ids(selectRules('ย.9', 'small', 'condo', {}).active);
    expect(got).not.toContain('Z10-FAR');
    expect(got).toContain('R-55-cl44');
  });
});
