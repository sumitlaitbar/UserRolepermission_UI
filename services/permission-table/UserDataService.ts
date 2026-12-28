
  import { BASE_URL } from "@/constants/env";
import { fetchAllAssignments, getAllUsers } from "@/utilities/constants";

  interface GetAllUsers {
    organizationId?: string | number;
    roleIds?: (string | number)[];
    appIds?: (string | number)[];
    status?: string;
    pageNumber?: number;
    pageSize?: number;
  
  }
  
  const PAGE_SIZE_DEFAULT = 100;

  export const getAllusers = async (
    filters: GetAllUsers = {}
  ) => {
    
    if(!filters.organizationId){
      return [];
    }
      const url = `${BASE_URL}${getAllUsers}`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationId: filters.organizationId,
          roleIds: filters.roleIds,
          appIds: filters.appIds,
          status: filters.status,
          pageNumber: filters.pageNumber ?? 1,
          pageSize: filters.pageSize ?? PAGE_SIZE_DEFAULT,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      return result ?? [];
    }
    
  
    

  // NEW: Fetch organization-unit assignments for multiple users
  export const getUserRolesByUsers = async (
    userIds: number[],
    organizationUnitIds: number[]
  ) => {
    const url = `${BASE_URL}${fetchAllAssignments}`;

    const requestBody = {
      userIds,
      organizationUnitIds,
    };

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(
        `User Role API Error: ${response.status}`
      );
    }

    const data = await response.json();

    return data ?? [];
  };

