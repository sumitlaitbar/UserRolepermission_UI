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
        console.log("Organization IDs:", organizationId);
        console.log("Role IDs sent to Apps API:", roleIds);

        const data = await getApps(organizationId, roleIds);

        if (!isActive) return;

        console.log("Apps API response:", data);

        const options: DsSelectOption[] = data.map((app, index) => ({
          label: app.appName,
          // value: `${app.appId}-${index}`, if duplicate
          value: String(app.appId),
        }));

        setAppOptions(options);
      } catch (error) {
        if (!isActive) return;

        console.error("Fetching apps failed:", error);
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

export default Apps;
