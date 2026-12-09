"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { getOrganizations } from "@/User-Role-Permission/services/organization/organizationService";

import styles from "./Organization.module.css";
import React, { useEffect } from "react";
import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

const Organization = () => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { organizationOptions, selectedOrganization } = context;

  const { setOrganizationOptions, setSelectedOrganization } = ActionContext;

  useEffect(() => {
    let isActive = true;
    const fetchOrganizationOptions = async () => {
      try {
        const data = await getOrganizations();

        const options: DsSelectOption[] = data.map((org) => ({
          value: String(org.organizationId),
          label: org.organizationName,
        }));

        setOrganizationOptions(options);
      } catch {
        if (!isActive) return;
        setOrganizationOptions([]);
      }
    };

    fetchOrganizationOptions();

    return () => {
      isActive = false;
    };
  }, [setOrganizationOptions]);

  return (
    <div className={styles.OrgdropdownContainer}>
      <DsSingleSelect
        id="Organization"
        label="Select Organization"
        placeholder="Select Organization"
        isRequired={true}
        isTypeSearchable={true}
        options={organizationOptions}
        selectedOption={selectedOrganization}
        setSelectOption={setSelectedOrganization}
      />
    </div>
  );
};

export default React.memo(Organization);
