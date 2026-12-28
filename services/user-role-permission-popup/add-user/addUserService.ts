
import { BASE_URL } from "@/constants/env";
import { AddUserRoleRequest, AddUserRoleResponse } from "@/types/add-user/addUserRole.types";
import { createUserRoles } from "@/utilities/constants";

export const addUserRoles = async (
  request: AddUserRoleRequest
): Promise<AddUserRoleResponse> => {

    const response = await fetch(`${BASE_URL}${createUserRoles}`, {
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

