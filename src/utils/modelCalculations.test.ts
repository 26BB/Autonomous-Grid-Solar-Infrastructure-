import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getRequiredDocks,
  calculatePaybackMonths,
  formatPaybackLabel,
} from './modelCalculations';

describe('modelCalculations', () => {
  it('sizes docks correctly for solar MW portfolios vs line-mile grids', () => {
    assert.equal(getRequiredDocks('solar', 5), 1);
    assert.equal(getRequiredDocks('solar', 45), 2);
    assert.equal(getRequiredDocks('solar', 100), 4);
    assert.equal(getRequiredDocks('solar', 300), 12);

    assert.equal(getRequiredDocks('coop', 500), 1);
    assert.equal(getRequiredDocks('coop', 1850), 2);
    assert.equal(getRequiredDocks('iou', 3600), 4);
    assert.equal(getRequiredDocks('iou', 10000), 11);
  });

  it('returns N/A when recurring SaaS meets or exceeds annual spend', () => {
    assert.equal(calculatePaybackMonths(105000, 50000, 96000), 'N/A');
    assert.equal(calculatePaybackMonths(105000, 96000, 96000), 'N/A');
    assert.equal(formatPaybackLabel('N/A'), 'N/A');
  });

  it('computes and clamps positive payback timelines accurately', () => {
    assert.equal(calculatePaybackMonths(17500, 240000, 16000), '2.4');
    assert.equal(calculatePaybackMonths(43750, 50000, 40000), '24.0');
    assert.equal(calculatePaybackMonths(50000, 100000, 50000), '12.0');
    assert.equal(formatPaybackLabel('12.0'), '12.0 Months');
  });
});
