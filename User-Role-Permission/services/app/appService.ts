import { BASE_URL } from "@/User-Role-Permission/constants/env";

export interface AppServiceApiResponse {
  appId: string | number;
  appName: string;
}

export const getApps = async (
  organizationId: number | undefined,
  roleIds: string[] = []
): Promise<AppServiceApiResponse[]> => {
  try {
    const queryParams = new URLSearchParams();

     if(organizationId !== undefined)
     {
      queryParams.append("organizationIds", String(organizationId));
     }

    roleIds.forEach((id) => {
      queryParams.append("roleIds", String(id));
    });

    const response = await fetch(
      `${BASE_URL}/api/apps?${queryParams.toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Fetch Apps Error:", error);
    throw error;
  }
};