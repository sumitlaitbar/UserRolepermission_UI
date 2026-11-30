
import { BASE_URL } from "@/User-Role-Permission/constants/env";

export interface RoleApiResponse {
  roleName: string;
  roleIds: number[];
}

export const getRoles = async (
  organizationId: number | undefined
): Promise<RoleApiResponse[]> => {
  try {
    const params = new URLSearchParams();

    if(organizationId!==undefined)
    {
     params.append("organizationId",String(organizationId));
    }
    const response = await fetch(
      `${BASE_URL}/api/Roles?${params.toString()}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: RoleApiResponse[] = await response.json();

    return data;
  } catch (error) {
    console.error("Error fetching roles:", error);
    throw error;
  }
};
