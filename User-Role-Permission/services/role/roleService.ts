
import { BASE_URL } from "@/User-Role-Permission/constants/env";

export interface RoleApiResponse {
  roleName: string;
  roleIds: number[];
}

export const getRoles = async (
  organizationId: number | undefined
): Promise<RoleApiResponse[]> => {

      if(organizationId===undefined)return[];

    const response = await fetch(
      `${BASE_URL}/api/Roles`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body:JSON.stringify({organizationId})
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: RoleApiResponse[] = await response.json();

    return data;
  
};
