import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnalyticsCharts, ProjectProposalAnalytics } from './AdminDashboard';

describe('Admin dashboard analytics', () => {
  it('renders project totals separately from proposal totals and statuses', () => {
    const markup = renderToStaticMarkup(
      <ProjectProposalAnalytics
        loading={false}
        analytics={{
          projects: { available: true, active: 0, completed: 2 },
          proposals: {
            available: true,
            total: 4,
            byStatus: { submitted: 2, approved: 1, rejected: 1 }
          }
        }}
      />
    );

    expect(markup).toContain('Project Statistics');
    expect(markup).toMatch(/Active Projects<\/span><p[^>]*>0<\/p>/);
    expect(markup).toMatch(/Completed Projects<\/span><p[^>]*>2<\/p>/);
    expect(markup).toContain('Proposal Statistics');
    expect(markup).toContain('Total Proposals');
    expect(markup).toMatch(/Total Proposals<\/span><p[^>]*>4<\/p>/);
    expect(markup).toContain('Submitted');
    expect(markup).toContain('Approved');
    expect(markup).toContain('Rejected');
  });

  it('shows empty states instead of rendering zero-only charts', () => {
    const markup = renderToStaticMarkup(
      <AnalyticsCharts
        loading={false}
        analytics={{
          users: { byRole: {} },
          collaborations: { bySupportType: {} },
          challenges: {
            available: true,
            byStatus: {},
            byCategory: {},
            byDistrict: {}
          }
        }}
      />
    );

    expect(markup.match(/No data available yet/g)).toHaveLength(5);
    expect(markup).toContain('Users by Role');
    expect(markup).toContain('Collaborations by Support Type');
    expect(markup).toContain('Challenges by Status');
    expect(markup).toContain('Challenges by Category');
    expect(markup).toContain('Challenges by District');
  });
});
