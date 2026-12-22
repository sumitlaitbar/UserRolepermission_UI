"use client";

import React, { useEffect, useRef } from "react";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { getApps } from "@/User-Role-Permission/services/app/appService";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";

interface AppsProps {
  organizationId: number | undefined;
  roleIds?: string[];
}
const EMPTY_ROLE_IDS: string[] = [];
const Apps: React.FC<AppsProps> = ({ organizationId, roleIds = EMPTY_ROLE_IDS }) => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { appOptions, selectedApps } = context;
  const { setAppOptions, setSelectedApps } = ActionContext;

  const previousOrganizationIdRef = useRef(organizationId);

  useEffect(() => {
    let isActive = true;
    const organizationChanged = previousOrganizationIdRef.current !== organizationId;
    previousOrganizationIdRef.current = organizationId;

    const fetchApps = async () => {
      setAppOptions([]);
      if (organizationChanged) {
        setSelectedApps([]);
      }

      if (organizationId === undefined) {
        return;
      }

      try {
        const data = await getApps(organizationId, roleIds.map(Number));
        const Apps = data ?? [];
        if (!isActive) return;

        const options: DsSelectOption[] = Apps.map((app) => ({
          label: app.appName,
          value: String(app.appId),
        }));

        setAppOptions(options);
        setSelectedApps((current) =>
          current.filter((selected) => options.some((option) => option.value === selected.value))
        );
      } catch {
        if (!isActive) return;
        setAppOptions([]);
        setSelectedApps([]);
      }
    };

    fetchApps();

    return () => {
      isActive = false;
    };
  }, [organizationId, roleIds, setAppOptions, setSelectedApps]);

  return (
    <DsMultiSelect
      id="Apps"
      label="Apps"
      placeholder="Select Apps"
      options={appOptions ?? []}
      selectedOptions={selectedApps ?? []}
      setSelectOptions={setSelectedApps}
      isTypeSearchable={true}
      isOptionMultiLine={true}
    />
  );
};

export default React.memo(Apps);
