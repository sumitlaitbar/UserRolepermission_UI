
import { BASE_URL } from "@/User-Role-Permission/constants/env";

import {
  UpdateUserRoleRequest,
  UpdateUserRoleResponse,
  UserRoleApiResponse,
} from "@/User-Role-Permission/types/type";

// GET existing role assignments for selected user
export const getUserRoles = async (
  userId: number
): Promise<UserRoleApiResponse[]> => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/user-roles/${userId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching user roles:", error);
    throw error;
  }
};

// PATCH existing role assignments
export const updateUserRoles = async (
  userId: number,
  payload: UpdateUserRoleRequest
): Promise<UpdateUserRoleResponse> => {
  try {
    const response = await fetch(
      `${BASE_URL}/api/user-roles`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId:userId,
          assignments:payload.assignments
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
  } catch (error) {
    console.error("Error updating user roles:", error);
    throw error;
  }
};
