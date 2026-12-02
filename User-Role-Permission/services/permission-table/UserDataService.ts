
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
    try {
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
      filters.roleIds?.forEach((roleId) => {
        queryParams.append("roleIds", String(roleId));
      });

      // App filters
      filters.appIds?.forEach((appId) => {
        queryParams.append("appIds", String(appId));
      });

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
        String(filters.pageSize ?? 100)
      );

      const url = `${BASE_URL}/api/users?${queryParams.toString()}`;

      console.log("Users API URL:", url);

      const response = await fetch(url, {
        method: "GET",
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const result = await response.json();

      console.log("Users API Response:", result);

      return result;

    } catch (error) {
      console.error("Error fetching users:", error);
      throw error;
    }
  };

  // NEW: Fetch organization-unit assignments for multiple users
  // export const getUserRolesByUsers = async (
  //   userIds: number[],
  //   organizationUnitIds: number[]
  // ): Promise<{ userId: number; organizationUnitId: number }[]> => {
  //   try {
  //     if (userIds.length === 0 || organizationUnitIds.length === 0) {
  //       return [];
  //     }

  //     const response = await fetch(
  //       `${BASE_URL}/api/user-roles/by-users`,
  //       {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //           accept: "*/*",
  //         },
  //         body: JSON.stringify({
  //           userIds,
  //           organizationUnitIds,
  //         }),
  //       }
  //     );

  //     if (!response.ok) {
  //       throw new Error(`User Role API Error: ${response.status}`);
  //     }

  //     const result = await response.json();

  //     console.log("User Role Assignments API Response:", result);

  //     return result;
  //   } catch (error) {
  //     console.error("Error fetching user role assignments:", error);
  //     throw error;
  //   }
  // };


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

    console.log("User Role API URL:", url);
    console.log("User Role API Request:", requestBody);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();

    console.log("User Role API Status:", response.status);
    console.log("User Role API Response:", responseText);

    if (!response.ok) {
      throw new Error(
        `User Role API Error: ${response.status} - ${responseText}`
      );
    }

    return responseText ? JSON.parse(responseText) : [];
  };
