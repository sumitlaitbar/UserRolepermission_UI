"use client";

import { useMemo, useState } from "react";

import Apps from "./app/App";
import Organization from "./organization/Organization";
import Role from "./role/Role";

import styles from "./UserRolePermissionPage.module.css";

import { useUserRolePermissionContext } from "../context/UserRolePermissionContext";

import SearchUser from "./search-by-user/SearchUser";
import UserData from "./permission-table/UserData";

import AddUserRolePopup from "./user-role-permission-popup/add-user/AddUserRolePopup";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import IconFactory from "@/lib/Elements/IconComponent";
import DsApplication from "@/lib/Elements/ERPComponents/DsApplicationComponents/DsApplication";
import Toaster from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import useOrganizationId from "../hooks/useOrganizationId";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "../constants/toaster";

export const UserRolePermissionPage = () => {
  const { context, ActionContext } = useUserRolePermissionContext();
  const { setRefreshKey } = ActionContext;
  const { selectedRoles } = context;
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);

  const organizationId = useOrganizationId();

  const roleIds = useMemo(
    () => selectedRoles.flatMap((role) => String(role.value).split(",").filter(Boolean)),
    [selectedRoles]
  );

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
            <Role organizationId={organizationId} />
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
      <Toaster id={USER_ROLE_PERMISSION_TOASTER_ID} position="top" />
    </>
  );
};
