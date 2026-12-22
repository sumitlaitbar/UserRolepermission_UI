"use client";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { getOrganizations } from "@/User-Role-Permission/services/organization/organizationService";
import React, { useEffect } from "react";
import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import IconFactory from "@/lib/Elements/IconComponent";
import styles from "./Organization.module.css";

const Organization = () => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { organizationOptions, selectedOrganization } = context;

  const { setOrganizationOptions, setSelectedOrganization } = ActionContext;

  useEffect(() => {
    let isActive = true;
    const fetchOrganizationOptions = async () => {
      try {
        const data = await getOrganizations();
        const organization = data ?? [];

        const options: DsSelectOption[] = organization.map((org) => ({
          value: String(org.organizationId),
          label: org.organizationName,
        }));
        if (!isActive) return;
        setOrganizationOptions(options);
        setSelectedOrganization(
          (current) => current ?? options.find((option) => option.value === "10")
        );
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
    <DsSingleSelect
      containerClasses={styles.organizationSelect}
      startIcon={<IconFactory name="ipcaLab" />}
      id="Organization"
      label="Select Organization"
      placeholder="Select Organization"
      isRequired={true}
      isTypeSearchable={true}
      options={organizationOptions}
      selectedOption={selectedOrganization}
      setSelectOption={setSelectedOrganization}
    />
  );
};

export default React.memo(Organization);
