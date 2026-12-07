import { apiGet, apiPatch, apiPost } from './client';
import type {
  CandidateIntro,
  DiscoverableSettings,
  FeatureFlags,
  OrgSummary,
  PoolResumeSummary,
  RecruiterRole,
  Shortlist,
} from '../types';

export function getFeatureFlags(signal?: AbortSignal) {
  return apiGet<FeatureFlags>(null, '/config/features', undefined, signal);
}

export function getDiscoverable(token: string, signal?: AbortSignal) {
  return apiGet<DiscoverableSettings>(token, '/users/me/discoverable', undefined, signal);
}

export function updateDiscoverable(
  token: string,
  payload: DiscoverableSettings,
  signal?: AbortSignal,
) {
  return apiPatch<DiscoverableSettings>(token, '/users/me/discoverable', payload, signal);
}

export function listMyIntros(token: string, signal?: AbortSignal) {
  return apiGet<CandidateIntro[]>(token, '/intros', undefined, signal);
}

export function acceptIntro(token: string, introId: string) {
  return apiPost<{ id: string; status: string }>(token, `/intros/${introId}/accept`, {});
}

export function declineIntro(token: string, introId: string) {
  return apiPost<{ id: string; status: string }>(token, `/intros/${introId}/decline`, {});
}

export function listOrgs(token: string, signal?: AbortSignal) {
  return apiGet<OrgSummary[]>(token, '/recruiter/orgs', undefined, signal);
}

export function createOrg(token: string, name: string) {
  return apiPost<OrgSummary>(token, '/recruiter/orgs', { name });
}

export function listRoles(token: string, orgId: string, signal?: AbortSignal) {
  return apiGet<RecruiterRole[]>(token, `/recruiter/orgs/${orgId}/roles`, undefined, signal);
}

export function createRole(
  token: string,
  orgId: string,
  payload: {
    title: string;
    must_have_skills: string[];
    nice_to_have_skills: string[];
    location?: string | null;
    experience_min?: number | null;
    salary_min?: number | null;
    salary_max?: number | null;
  },
) {
  return apiPost<RecruiterRole>(token, `/recruiter/orgs/${orgId}/roles`, payload);
}

export function addPoolResume(
  token: string,
  orgId: string,
  payload: { label: string; resume_text: string; years_experience?: number | null; location?: string | null },
) {
  return apiPost<PoolResumeSummary>(token, `/recruiter/orgs/${orgId}/resumes`, payload);
}

export function getShortlist(token: string, roleId: string) {
  return apiGet<Shortlist>(token, `/recruiter/roles/${roleId}/shortlist`);
}

export function requestIntro(token: string, roleId: string, candidateId: string) {
  return apiPost<{ id: string; status: string }>(token, `/recruiter/roles/${roleId}/intros`, {
    candidate_id: candidateId,
  });
}
