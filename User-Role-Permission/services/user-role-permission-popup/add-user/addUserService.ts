
import { BASE_URL } from "@/User-Role-Permission/constants/env";

import type {
  AddUserRoleRequest,
  AddUserRoleResponse,
  RoleAppResponse,
} from "@/User-Role-Permission/types/type";


export const addUserRoles = async (
  request: AddUserRoleRequest
): Promise<AddUserRoleResponse> => {
  try {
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
  } catch (error) {
    console.error("Add User Role API Error:", error);
    throw error;
  }
};

export const getAppsByRoleIds = async (
  organizationId: number,
  roleIds: number[]
): Promise<RoleAppResponse[]> => {
  const params = new URLSearchParams();

  params.append("organizationId", String(organizationId));

  roleIds.forEach((roleId) => {
    params.append("roleIds", String(roleId));
  });

  const response = await fetch(
    `${BASE_URL}/api/Roles/Apps?${params.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch Apps for selected Role");
  }

  return response.json();
};

