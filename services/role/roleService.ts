
import { BASE_URL } from "@/constants/env";
import { getAllRoles, getRolesByAppId } from "@/utilities/constants";

export interface RoleApiResponse {
  roleName: string;
  roleIds: number[];
}

// Fetch all roles belonging to an organization
export const getRoles = async (
  organizationId: number | undefined
): Promise<RoleApiResponse[]> => {
  if (organizationId === undefined) return [];

  const response = await fetch(`${BASE_URL}${getAllRoles}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ organizationId }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: RoleApiResponse[] = await response.json();

  return data ?? [];
};

// Fetch roles belonging to a selected application
export const getRolesByApps = async (
  organizationId: number,
  appIds: string[] = []
): Promise<RoleApiResponse[]> => {
  if (!organizationId || appIds.length === 0) return [];

  const response = await fetch(
    `${BASE_URL}${getRolesByAppId}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        organizationId,
        appIds: appIds.map(Number),
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
};