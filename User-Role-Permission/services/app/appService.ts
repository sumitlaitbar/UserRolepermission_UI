import { BASE_URL } from "@/User-Role-Permission/constants/env";
import { RoleAppResponse } from "@/User-Role-Permission/types/type";


export interface AppServiceApiResponse {
  appId: string | number;
  appName: string;
}

export const  getApps = async (
  organizationId: number | undefined,
  roleIds : string[] = []
): Promise<AppServiceApiResponse[]> => {

    const UniqueRoleIds = [
      ...new Set(
        roleIds
           .flatMap((roleId)=>String(roleId).split(","))
          .map((id)=>id.trim())
          .filter(Boolean)
      ),
    ]
    
    if(organizationId===undefined)return[];

    const response = await fetch(
      `${BASE_URL}/api/apps`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body:JSON.stringify({
          organizationId:organizationId,
          roleIds:UniqueRoleIds
        })
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }
  
    const data = await response.json()

    return data ?? [];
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
    return [];
  }

  const url = `${BASE_URL}/api/Roles/Apps`;


  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      organizationId: organizationId,
      roleIds: uniqueRoleIds,
    }),
  });


  if (!response.ok) {
    throw new Error(
      `Failed to fetch apps for selected roles. Status: ${response.status}`
    );
  }

  const data : RoleAppResponse[] = await response.json();

  return data ?? [];
};
  