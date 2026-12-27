import type {
  AppPreferences,
  CampaignCreatePayload,
  CampaignDetail,
  CampaignExportEnvelope,
  CampaignSummary,
  CampaignUpdatePayload,
} from "../types/campaign";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function getPreferences(): Promise<AppPreferences> {
  return request<AppPreferences>("/api/preferences");
}

export function updatePreferences(
  payload: Partial<AppPreferences>
): Promise<AppPreferences> {
  return request<AppPreferences>("/api/preferences", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function listCampaigns(): Promise<CampaignSummary[]> {
  return request<CampaignSummary[]>("/api/campaigns");
}

export function getCampaign(id: number): Promise<CampaignDetail> {
  return request<CampaignDetail>(`/api/campaigns/${id}`);
}

export function createCampaign(
  payload: CampaignCreatePayload
): Promise<CampaignDetail> {
  return request<CampaignDetail>("/api/campaigns", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCampaign(
  id: number,
  payload: CampaignUpdatePayload
): Promise<CampaignDetail> {
  return request<CampaignDetail>(`/api/campaigns/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function duplicateCampaign(id: number): Promise<CampaignDetail> {
  return request<CampaignDetail>(`/api/campaigns/${id}/duplicate`, {
    method: "POST",
  });
}

export function deleteCampaign(id: number): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/api/campaigns/${id}`, {
    method: "DELETE",
  });
}

export function exportCampaign(id: number): Promise<CampaignExportEnvelope> {
  return request<CampaignExportEnvelope>(`/api/campaigns/${id}/export`);
}

export function importCampaign(
  envelope: CampaignExportEnvelope
): Promise<CampaignDetail> {
  return request<CampaignDetail>("/api/campaigns/import", {
    method: "POST",
    body: JSON.stringify(envelope),
  });
}
