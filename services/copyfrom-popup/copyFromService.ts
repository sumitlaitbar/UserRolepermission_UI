import { BASE_URL } from "@/constants/env";
import { CopyUserRolesApiResponse, CopyUserRolesPayload } from "@/hooks/user-role-permission-popup/copyfrom-popup/useCopyFrom";
import { copyPermissions } from "@/utilities/constants";

export const copyUserRoles = async (
  payload: CopyUserRolesPayload 
): Promise<CopyUserRolesApiResponse> => {
  // Implementation for copying user roles

  const response = await fetch(
    `${BASE_URL}${copyPermissions}`,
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