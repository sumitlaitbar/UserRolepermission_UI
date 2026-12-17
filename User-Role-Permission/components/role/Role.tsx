"use client";

import React, { useEffect, useMemo, useRef } from "react";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";

import { getRoles, getRolesByApps } from "@/User-Role-Permission/services/role/roleService";

import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";

interface RoleProps {
  organizationId: number | undefined;
  appIds?: string[];
}

const Role: React.FC<RoleProps> = ({ organizationId, appIds = [] }) => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { roleOptions, selectedRoles } = context;

  const { setRoleOptions, setSelectedRoles } = ActionContext;

  const previousOrganizationIdRef = useRef(organizationId);

  // Stable value for selected application IDs
  const appIdsKey = useMemo(() => appIds.map(String).sort().join(","), [appIds]);

  useEffect(() => {
    let isActive = true;
    const organizationChanged = previousOrganizationIdRef.current !== organizationId;
    previousOrganizationIdRef.current = organizationId;

    const fetchRoles = async () => {
      if (organizationChanged) {
        setSelectedRoles([]);
      }

      if (organizationId === undefined) {
        setRoleOptions([]);
        setSelectedRoles([]);
        return;
      }

      try {
        let data;

        const selectedAppIds = appIdsKey ? appIdsKey.split(",") : [];

        if (selectedAppIds.length > 0) {
          // Applications selected: fetch only their roles
          console.log("Fetching roles for AppIds:", selectedAppIds);

          data = await getRolesByApps(organizationId, selectedAppIds);
        } else {
          // No applications selected: fetch all organization roles
          console.log("Fetching all organization roles:", organizationId);

          data = await getRoles(organizationId);
        }

        if (!isActive) return;

        const options: DsSelectOption[] = (data ?? []).map((role) => ({
          label: role.roleName,
          value: role.roleIds.map(String).join(","),
        }));

        console.log("roles", options);
        setRoleOptions(options);
        setSelectedRoles((current) =>
          current.filter((selected) => {
            const selectedRoleIds = new Set(
              String(selected.value)
                .split(",")
                .map((id) => id.trim())
                .filter(Boolean)
            );

            return options.some((option) =>
              String(option.value)
                .split(",")
                .some((id) => selectedRoleIds.has(id.trim()))
            );
          })
        );
      } catch (error) {
        console.error("Error fetching roles:", error);

        if (!isActive) return;

        setRoleOptions([]);
        setSelectedRoles([]);
      }
    };

    fetchRoles();

    return () => {
      isActive = false;
    };
  }, [organizationId, appIdsKey]);

  return (
    <DsMultiSelect
      id="Role"
      label="Roles"
      placeholder="Select Roles"
      options={roleOptions ?? []}
      selectedOptions={selectedRoles ?? []}
      setSelectOptions={setSelectedRoles}
      isTypeSearchable={true}
      isOptionMultiLine={true}
    />
  );
};

export default React.memo(Role);
