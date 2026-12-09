
  import { BASE_URL } from "@/User-Role-Permission/constants/env";

  interface GetAllUsersParams {
    organizationId?: string | number;
    roleIds?: (string | number)[];
    appIds?: (string | number)[];
    searchTerm?: string;
    status?: string;
    pageNumber?: number;
    pageSize?: number;
  }

  export const getAllusers = async (
    filters: GetAllUsersParams = {}
  ) => {
      const PAGE_SIZE_DEFAULT = 100;
      
      const queryParams = new URLSearchParams();

      // Organization filter
      if (
        filters.organizationId !== undefined &&
        filters.organizationId !== null
      ) {
        queryParams.append(
          "organizationId",
          String(filters.organizationId)
        );
      }

      // Role filters
      if (filters.roleIds?.length) {  
        filters.roleIds.forEach((roleId) => {
          queryParams.append("roleIds", String(roleId));
        })
      }

        // App filters
        if(filters.appIds?.length) {
          filters.appIds.forEach((appId) => {
            queryParams.append("appIds", String(appId));
          });
        }
    
      // Search filter
      if (filters.searchTerm) {
        queryParams.append("searchTerm", filters.searchTerm);
      }
      // Status filter
      if (filters.status) {
        queryParams.append("status", filters.status);
      }

      // Pagination
      queryParams.append(
        "pageNumber",
        String(filters.pageNumber ?? 1)
      );

      queryParams.append(
        "pageSize",
        String(filters.pageSize ?? PAGE_SIZE_DEFAULT)
      );
    
  
      const url = `${BASE_URL}/api/users?${queryParams.toString()}`;

      const response = await fetch(url, {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      return result;
    }
    
  
    

  // NEW: Fetch organization-unit assignments for multiple users
  export const getUserRolesByUsers = async (
    userIds: number[],
    organizationUnitIds: number[]
  ) => {
    const url = `${BASE_URL}/api/user-roles/by-users`;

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

    return data
  };

