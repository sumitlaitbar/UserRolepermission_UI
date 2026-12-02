import { useCallback, useMemo } from "react";
import { useUserRolePermissionContext } from "../context/UserRolePermissionContext";

const useOrganizationId = () => {
      const { context } = useUserRolePermissionContext();
      const { selectedOrganization} = context;
 const organizationId = useMemo(() => {
    const value = selectedOrganization?.value;

    if (value === undefined || value === null || value === "") {
      return undefined;
    }

    const id = Number(value);

    return isFinite(id) && id > 0 ? id : undefined;
  }, [selectedOrganization]);

  return organizationId
  
}

export default useOrganizationId
