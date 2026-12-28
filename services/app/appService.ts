import { BASE_URL } from "@/constants/env";
import { RoleAppResponse } from "@/types/type";
import { getAllApps, getAppsByRoleId } from "@/utilities/constants";

export interface AppServiceApiResponse {
  appId: string | number;
  appName: string;
}

const normalizeRoleIds = (roleIds:(string | number)[]): number[] => {
    if(!Array.isArray(roleIds)) return[];
    if(roleIds === undefined || roleIds === null) return [];

     return [
      ... new Set(
        String(roleIds)
          .split(",")
          .map((id) => id.trim())
          .map(Number)
          .filter((id) => Number.isFinite(id) && id > 0)
          .filter(Boolean)
      )
     ]
};
  

const postRequest = async<T,>(url:string,reuqestBody:unknown):Promise<T> =>{
    
     const response = await fetch(url,{
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body:JSON.stringify(reuqestBody)
      })

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data: T = await response.json();

    return data;
}  

export const  getApps = async (
  organizationId: number | undefined,
  roleIds : number[] 
): Promise<AppServiceApiResponse[]> => {

 
 if(organizationId===undefined)return[];

  const uniqueRoleIds = normalizeRoleIds(roleIds)
  const url=  `${BASE_URL}${getAllApps}`;
  
   return postRequest<AppServiceApiResponse[]>(url,
    {
      organizationId,
      roleIds:uniqueRoleIds
    })
  
};

export const getAppsByRoleIds = async (
  organizationId: number,
  roleIds: number[]
): Promise<RoleAppResponse[]> => {
  
  const uniqueRoleIds = normalizeRoleIds(roleIds)

  if (organizationId===undefined || uniqueRoleIds.length === 0) {
    return [];
  }
  const url = `${BASE_URL}${getAppsByRoleId}`;
    
   return postRequest<RoleAppResponse[]>(url,
    {
      organizationId,
      roleIds:uniqueRoleIds
    })


};
  