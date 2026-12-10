import type { ParaStatus } from "@/design-system/tokens";

const API_BASE = `${import.meta.env.BASE_URL}api`;

export type UserRole = "hafiz" | "qari";

export interface IhsanUser {
  id: string;
  authProviderId: string;
  role: UserRole;
  displayName: string;
  city: string;
  focusTag: string;
  ramadanStartDate: string;
  createdAt: string;
}

export interface ApiParaRecord {
  paraNumber: number;
  status: ParaStatus;
  lastHeardAt: string | null;
  assessedByQariName: string | null;
  feedback: {
    tajwid: string;
    fluency: string;
    mutashabihat: string;
  };
  focus: string;
  updatedAt: string | null;
}

export interface ApiAssignment {
  id: string;
  hafizId: string;
  qariId: string | null;
  qariName: string;
  paraNumber: number;
  portionText: string;
  privateNote: string;
  isActive: boolean;
  assignedAt: string;
  completedAt: string | null;
}

export interface ApiSession {
  id: string;
  hafizId: string;
  qariId: string | null;
  qariName: string;
  scheduledDate: string;
  scheduledTime: string;
  portionText: string;
  mode: "Video call" | "In person";
  meetingUrl: string | null;
  status: "scheduled" | "completed" | "cancelled";
  createdAt: string;
}

export interface ApiRoadmapItem {
  id: string;
  hafizId: string;
  weekOffset: 0 | 1;
  dayLabel: string;
  paraNumber: number;
  portionText: string;
  prepared: boolean;
  createdAt: string;
}

export interface ApiReflection {
  id: string;
  hafizId: string;
  bodyText: string;
  createdAt: string;
}

export interface ActiveConnection {
  linkId: string;
  connectedAt: string;
  qari: {
    id: string;
    displayName: string;
    city: string;
  };
}

export interface HafizOverviewResponse {
  profile: IhsanUser;
  activeConnection: ActiveConnection | null;
  paras: Record<number, ApiParaRecord>;
  activeAssignment: ApiAssignment | null;
  assignmentHistory: ApiAssignment[];
  sessions: ApiSession[];
  roadmap: ApiRoadmapItem[];
  reflections: ApiReflection[];
}

export interface QariStudentSummary {
  linkId: string;
  connectedAt: string;
  id: string;
  displayName: string;
  city: string;
  focusTag: string;
  paras: Record<number, ApiParaRecord>;
  activeAssignment: ApiAssignment | null;
  upcomingSessions: ApiSession[];
  latestCompletedSession: ApiSession | null;
}

export interface InvitationCodeItem {
  id: string;
  qariId: string;
  code: string;
  status: "active" | "redeemed" | "revoked" | "expired";
  expiresAt: string;
  redeemedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error || `Request failed (${res.status})`,
      data?.code,
    );
  }
  return data as T;
}

export const ihsanApi = {
  getMe: () => apiFetch<{ authenticated: boolean; user: IhsanUser | null }>("/me"),

  completeOnboarding: (payload: {
    role: UserRole;
    displayName: string;
    city?: string;
    focusTag?: string;
  }) => apiFetch<{ user: IhsanUser }>("/onboarding", { method: "POST", body: JSON.stringify(payload) }),

  updateProfile: (payload: {
    displayName?: string;
    city?: string;
    focusTag?: string;
    ramadanStartDate?: string;
  }) => apiFetch<{ user: IhsanUser }>("/me", { method: "PATCH", body: JSON.stringify(payload) }),

  // Invitations & Connections
  createInvitation: (expiresInDays = 7) =>
    apiFetch<{ invitation: InvitationCodeItem }>("/invitations", {
      method: "POST",
      body: JSON.stringify({ expiresInDays }),
    }),

  listInvitations: () => apiFetch<{ invitations: InvitationCodeItem[] }>("/invitations"),

  revokeInvitation: (id: string) =>
    apiFetch<{ invitation: InvitationCodeItem }>(`/invitations/${id}/revoke`, { method: "POST" }),

  redeemInvitation: (code: string) =>
    apiFetch<{ connection: ActiveConnection }>("/invitations/redeem", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),

  disconnect: (linkId: string) =>
    apiFetch<{ disconnected: boolean }>(`/connections/${linkId}/disconnect`, { method: "POST" }),

  // Hafiz
  getHafizOverview: () => apiFetch<HafizOverviewResponse>("/hafiz/overview"),

  addRoadmapItem: (payload: {
    weekOffset: 0 | 1;
    dayLabel: string;
    paraNumber: number;
    portionText: string;
  }) => apiFetch<{ item: ApiRoadmapItem }>("/hafiz/roadmap", { method: "POST", body: JSON.stringify(payload) }),

  toggleRoadmapItem: (id: string, prepared: boolean) =>
    apiFetch<{ item: ApiRoadmapItem }>(`/hafiz/roadmap/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ prepared }),
    }),

  deleteRoadmapItem: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/hafiz/roadmap/${id}`, { method: "DELETE" }),

  addReflection: (bodyText: string) =>
    apiFetch<{ reflection: ApiReflection }>("/hafiz/reflections", {
      method: "POST",
      body: JSON.stringify({ bodyText }),
    }),

  deleteReflection: (id: string) =>
    apiFetch<{ deleted: boolean }>(`/hafiz/reflections/${id}`, { method: "DELETE" }),

  // Qari
  listQariStudents: () => apiFetch<{ students: QariStudentSummary[] }>("/qari/students"),

  assessPara: (
    hafizId: string,
    paraNumber: number,
    payload: {
      status: ParaStatus;
      tajwidNote: string;
      fluencyNote: string;
      mutashabihatNote: string;
      revisionFocus: string;
    },
  ) =>
    apiFetch<{ assessment: any }>(`/qari/students/${hafizId}/paras/${paraNumber}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  createAssignment: (
    hafizId: string,
    payload: { paraNumber: number; portionText: string; privateNote: string },
  ) =>
    apiFetch<{ assignment: ApiAssignment }>(`/qari/students/${hafizId}/assignments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  scheduleSession: (
    hafizId: string,
    payload: {
      scheduledDate: string;
      scheduledTime: string;
      portionText: string;
      mode: "Video call" | "In person";
      meetingUrl?: string | null;
    },
  ) =>
    apiFetch<{ session: ApiSession }>(`/qari/students/${hafizId}/sessions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateSession: (
    sessionId: string,
    payload: { status?: "scheduled" | "completed" | "cancelled"; meetingUrl?: string | null },
  ) =>
    apiFetch<{ session: ApiSession }>(`/qari/sessions/${sessionId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
