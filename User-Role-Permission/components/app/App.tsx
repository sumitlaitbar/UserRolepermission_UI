"use client";

import React, { useEffect } from "react";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { getApps } from "@/User-Role-Permission/services/app/appService";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";
import style from "./App.module.css";
interface AppsProps {
  organizationId: number | undefined;
  roleIds?: string[];
}
const Apps: React.FC<AppsProps> = ({ organizationId, roleIds = [] }) => {
  const { context, ActionContext } = useUserRolePermissionContext();

  const { appOptions, selectedApps } = context;
  const { setAppOptions, setSelectedApps } = ActionContext;

  useEffect(() => {
    let isActive = true;

    const fetchApps = async () => {
      setAppOptions([]);
      setSelectedApps([]);

      if (organizationId === undefined) {
        return;
      }

      try {
        const data = await getApps(organizationId, roleIds);

        if (!isActive) return;

        const options: DsSelectOption[] = data.map((app) => ({
          label: app.appName,
          value: String(app.appId),
        }));

        setAppOptions(options);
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
    <div className={style.AppDropdownContainer}>
      <DsMultiSelect
        id="Apps"
        label="Select Apps"
        placeholder="Select Apps"
        options={appOptions ?? []}
        selectedOptions={selectedApps ?? []}
        setSelectOptions={setSelectedApps}
        isTypeSearchable={true}
        isOptionMultiLine={true}
      />
    </div>
  );
};

export default React.memo(Apps);
