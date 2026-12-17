
  import { BASE_URL } from "@/User-Role-Permission/constants/env";
  import { UpdateUserRoleRequest, UpdateUserRoleResponse } from "@/User-Role-Permission/types/edit-user/editUserRole.types";
  import { UserRoleApiResponse } from "@/User-Role-Permission/types/type";

  // GET existing role assignments for selected user
  export const getUserRoles = async (
    userId: number |undefined
  ): Promise<UserRoleApiResponse[]> => {
    
      const response = await fetch(
        `${BASE_URL}/api/user-roles/users-data`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(userId),
        }
      );
    
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
  
      const data = await response.json();
       return data ?? [];
  };

  // PATCH existing role assignments
  export const updateUserRoles = async (
    userId: number,
    payload: UpdateUserRoleRequest
  ): Promise<UpdateUserRoleResponse> => {

      const response = await fetch(
        `${BASE_URL}/api/user-roles`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...payload,
            userId,
          }),
        }
      );

      if (!response.ok) {
        const errorMessage = await response.text();

        throw new Error(
          errorMessage || `HTTP error! status: ${response.status}`
        );
      }

      return await response.json();
  };
