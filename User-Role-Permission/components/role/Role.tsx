"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import React, { useEffect } from "react";

import styles from "./Role.module.css";
import { getRoles } from "@/User-Role-Permission/services/role/roleService";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";

interface RoleProps {
  organizationId: number | undefined;
}

const Role: React.FC<RoleProps> = ({ organizationId }) => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { roleOptions, selectedRoles } = context;
  const { setRoleOptions, setSelectedRoles } = ActionContext;

  useEffect(() => {
    console.log("OrgId", organizationId);
    let isActive = true;

    const fetchRoles = async () => {
      setRoleOptions([]);
      setSelectedRoles([]);

      if (organizationId === undefined) {
        return;
      }

      try {
        const data = await getRoles(organizationId);

        if (!isActive) return;

        const options: DsSelectOption[] = data.map((role) => ({
          label: role.roleName,
          value: role.roleIds.map(String).join(","),
        }));

        setRoleOptions(options);
      } catch (error) {
        if (!isActive) return;

        console.error("Error fetching role options:", error);
        setRoleOptions([]);
        setSelectedRoles([]);
      }
    };

    fetchRoles();

    return () => {
      isActive = false;
    };
  }, [organizationId, setRoleOptions, setSelectedRoles]);

  return (
    <div className={styles.RoleDropdownContainer}>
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
    </div>
  );
};

export default Role;
