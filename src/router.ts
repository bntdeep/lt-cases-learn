import { CASE_IDS, type CaseId, type NumberId } from './types';

export type Route = { name: 'overview' } | { name: 'hard' } | { name: 'case'; id: CaseId; num?: NumberId };

export function caseHref(id: CaseId, num?: NumberId): string {
  return `#/case/${id}${num ? `/${num}` : ''}`;
}

export function parseRoute(hash: string): Route {
  const [, kind, id, num] = hash.replace(/^#/, '').split('/');
  if (kind === 'case' && CASE_IDS.includes(id as CaseId)) {
    return { name: 'case', id: id as CaseId, num: num === 'sg' || num === 'pl' ? num : undefined };
  }
  if (kind === 'hard') return { name: 'hard' };
  return { name: 'overview' };
}
