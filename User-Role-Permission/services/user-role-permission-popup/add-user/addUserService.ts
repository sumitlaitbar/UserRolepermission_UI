
import { BASE_URL } from "@/User-Role-Permission/constants/env";
import { AddUserRoleRequest, AddUserRoleResponse } from "@/User-Role-Permission/types/add-user/addUserRole.types";

export const addUserRoles = async (
  request: AddUserRoleRequest
): Promise<AddUserRoleResponse> => {

    const response = await fetch(`${BASE_URL}/api/user-roles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorMessage = await response.text();

      throw new Error(
        errorMessage || "Failed to add user role assignments."
      );
    }

    const result: AddUserRoleResponse = await response.json();

    return result;
   
};

