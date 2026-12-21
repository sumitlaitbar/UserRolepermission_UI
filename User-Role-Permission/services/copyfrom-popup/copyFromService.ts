import { BASE_URL } from "@/User-Role-Permission/constants/env";
import { CopyUserRolesApiResponse, CopyUserRolesPayload } from "@/User-Role-Permission/hooks/user-role-permission-popup/copyfrom-popup/useCopyFrom";

export const copyUserRoles = async (
  payload: CopyUserRolesPayload 
): Promise<CopyUserRolesApiResponse> => {
  // Implementation for copying user roles

  const response = await fetch(
    `${BASE_URL}/api/user-roles/copy`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sourceUserId: payload.sourceUserId,
        destinationUserIds: payload.destinationUserIds,
      }),
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
}