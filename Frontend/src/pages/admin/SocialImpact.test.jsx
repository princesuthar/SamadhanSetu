import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ImpactRecordsList, parseBeneficiariesCount } from './SocialImpact';

describe('Social impact records', () => {
  it.each([-1, '-1', 0, '0', 1.5, '1.5', '', undefined, null, 'invalid'])(
    'rejects invalid beneficiary input %s',
    (value) => {
      expect(parseBeneficiariesCount(value)).toBeNull();
    }
  );

  it.each([['1', 1], ['2', 2], ['1200', 1200]])(
    'accepts positive whole beneficiary input %s',
    (value, expected) => {
      expect(parseBeneficiariesCount(value)).toBe(expected);
    }
  );

  it('renders beneficiary and linked-project information', () => {
    const markup = renderToStaticMarkup(
      <ImpactRecordsList
        impacts={[{
          _id: 'impact-1',
          projectId: 'project-1',
          projectTitle: 'Community Water Filtration',
          beneficiariesCount: 1200,
          targetGroup: 'Rural households',
          outcomeSummary: 'Residents now have treated water.',
          impactMetrics: 'Waterborne illness reports decreased.',
          completedAt: '2026-10-12T00:00:00.000Z'
        }]}
        loading={false}
        error=""
        onRefresh={() => {}}
        onDelete={() => {}}
      />
    );

    expect(markup).toContain('1,200 beneficiaries');
    expect(markup).toContain('Rural households');
    expect(markup).toContain('Linked project');
    expect(markup).toContain('Residents now have treated water.');
    expect(markup).toContain('Key Metrics:');
  });

  it('shows loading, empty, and API error states distinctly', () => {
    const renderList = (props) => renderToStaticMarkup(
      <ImpactRecordsList
        impacts={[]}
        loading={false}
        error=""
        onRefresh={() => {}}
        onDelete={() => {}}
        {...props}
      />
    );

    expect(renderList({ loading: true })).toContain('Loading impact records...');
    expect(renderList({ loading: false })).toContain('No Impact Recorded Yet');
    const errorMarkup = renderList({ loading: false, error: 'Could not load impact records.' });
    expect(errorMarkup).toContain('Could not load impact records.');
    expect(errorMarkup).not.toContain('No Impact Recorded Yet');
  });
});
