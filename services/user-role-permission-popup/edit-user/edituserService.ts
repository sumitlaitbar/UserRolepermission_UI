
  import { BASE_URL } from "@/constants/env";
  import { UpdateUserRoleRequest, UpdateUserRoleResponse } from "@/types/edit-user/editUserRole.types";
  import { UserRoleApiResponse } from "@/types/type";
import { getUsersData, updatePermissions } from "@/utilities/constants";

  // GET existing role assignments for selected user
  export const getUserRoles = async (
    userId: number |undefined
  ): Promise<UserRoleApiResponse[]> => {
    
      const response = await fetch(
        `${BASE_URL}${getUsersData}`,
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
        `${BASE_URL}${updatePermissions}`,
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
