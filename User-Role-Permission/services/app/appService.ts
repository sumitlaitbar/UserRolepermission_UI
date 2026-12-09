import { BASE_URL } from "@/User-Role-Permission/constants/env";
import { RoleAppResponse } from "@/User-Role-Permission/types/type";

export interface AppServiceApiResponse {
  appId: string | number;
  appName: string;
}

export const  getApps = async (
  organizationId: number | undefined,
  roleIds: string[] = []
): Promise<AppServiceApiResponse[]> => {
    const queryParams = new URLSearchParams();

     if(organizationId !== undefined)
     {
      queryParams.append("organizationId", String(organizationId));
     }

    roleIds.forEach((roleId) => {
      queryParams.append("roleIds", String(roleId));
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
};


export const getAppsByRoleIds = async (
  organizationId: number,
  roleIds: number[]
): Promise<RoleAppResponse[]> => {
  const uniqueRoleIds = [
    ...new Set(
      roleIds
        .map(Number)
        .filter((id) => Number.isFinite(id) && id > 0)
    ),
  ];

  if (uniqueRoleIds.length === 0) {
    console.warn("No RoleIds provided to getAppsByRoleIds.");
    return [];
  }

  const params = new URLSearchParams();

  params.append("organizationId", String(organizationId));

  uniqueRoleIds.forEach((roleId) => {
    params.append("roleIds", String(roleId));
  });

  const url = `${BASE_URL}/api/Roles/Apps?${params.toString()}`;

  console.log("GET APPS BY ROLE IDS URL:", url);
  console.log("OrganizationId:", organizationId);
  console.log("RoleIds:", uniqueRoleIds);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  console.log("Apps API HTTP Status:", response.status);

  if (!response.ok) {
    const errorText = await response.text();

    console.error("Apps API ERROR:", errorText);

    throw new Error(
      `Failed to fetch apps for selected roles. Status: ${response.status}`
    );
  }

  const result: RoleAppResponse[] = await response.json();

  console.log("Apps API FULL RESPONSE:", result);

  return result;
};
