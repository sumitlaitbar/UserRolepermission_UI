"use client";

import { useMemo, useState } from "react";
import Apps from "../app/App";
import Organization from "../organization/Organization";
import Role from "../role/Role";
import { useUserRolePermissionContext } from "../../context/UserRolePermissionContext";
import SearchUser from "../search-user/SearchUser";
import UserData from "../permission-table/UserData";

import AddUserRolePopup from "../user-role-permission-popup/add-user/AddUserRolePopup";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import IconFactory from "@/lib/Elements/IconComponent";
import DsApplication from "@/lib/Elements/ERPComponents/DsApplicationComponents/DsApplication";
import Toaster from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import useOrganizationId from "../../hooks/useOrganizationId";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "../../constants/toaster";
import CopyFrom from "../user-role-permission-popup/copyfrom-popup/CopyFrom";
import styles from "./UserRolePermissionLogPage.module.css";

export const UserRolePermissionLogPage = () => {
  const { context, ActionContext } = useUserRolePermissionContext();
  const { setRefreshKey } = ActionContext;
  const { selectedRoles, selectedApps } = context;
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [isCopyPopupOpen, setIsCopyPopupOpen] = useState(false);

  const organizationId = useOrganizationId();

  const roleIds = useMemo(
    () => selectedRoles.flatMap((role) => String(role.value).split(",").filter(Boolean)),
    [selectedRoles]
  );

  const appIds = useMemo(() => selectedApps.map((app) => String(app.value)), [selectedApps]);
  return (
    <>
      <DsApplication
        appTitle="User Role Permission"
        appMenu={
          <div className={styles.applicationMenu}>
            <SearchUser />
            <DsButton
              id="NewButton"
              label="New"
              buttonSize="btnMedium"
              buttonColor="btnPrimary"
              buttonViewStyle="btnOutlined"
              className={styles.NewButton}
              startIcon={<IconFactory className={styles.NewButton} name="add" />}
              onClick={() => setIsAddPopupOpen(true)}
              disable={organizationId === undefined}
            />
            <button
              type="button"
              className={styles.copyButton}
              disabled={organizationId === undefined}
              aria-label="Copy user role permissions"
              title={
                organizationId === undefined ? "Select an organization before copying" : "Copy"
              }
              onClick={() => setIsCopyPopupOpen(true)}
            >
              <IconFactory name="copy" />
            </button>
          </div>
        }
      >
        <div className={styles.DropdownContainer}>
          <div className={styles.filterField}>
            <label className={styles.filterLabel} htmlFor="Organization">
              Organization
            </label>
            <Organization />
          </div>
          <div className={styles.filterField}>
            <label className={styles.filterLabel} htmlFor="Role">
              Role
            </label>
            <Role organizationId={organizationId} appIds={appIds} />
          </div>
          <div className={styles.filterField}>
            <label className={styles.filterLabel} htmlFor="Apps">
              Application
            </label>
            <Apps organizationId={organizationId} roleIds={roleIds} />
          </div>
        </div>

        <div className={styles.maintable}>
          <UserData />
        </div>

        <AddUserRolePopup
          isOpen={isAddPopupOpen}
          onClose={() => setIsAddPopupOpen(false)}
          onRefresh={() => setRefreshKey((prev) => prev + 1)}
        />
      </DsApplication>

      <CopyFrom
        isOpen={isCopyPopupOpen}
        onClose={() => setIsCopyPopupOpen(false)}
        onRefresh={() => setRefreshKey((prev) => prev + 1)}
      />

      <Toaster id={USER_ROLE_PERMISSION_TOASTER_ID} position="top" />
    </>
  );
};
