import { apiClient } from "./apiClient";
import { type Activity, type TimelineResponse } from "@/types/activities";

class ActivitiesService {
  async getTimeline(
    limit?: number,
    page?: number
  ): Promise<TimelineResponse> {
    const params = new URLSearchParams();
    if (limit) params.append("limit", limit.toString());
    if (page) params.append("page", page.toString());

    const url = `/activities${params.toString() ? `?${params.toString()}` : ""}`;
    return apiClient.get<TimelineResponse>(url);
  }
}

export const activitiesService = new ActivitiesService();

export type { Activity, TimelineResponse } from "@/types/activities";
