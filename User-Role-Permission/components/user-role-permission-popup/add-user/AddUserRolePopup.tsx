"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import React from "react";

import styles from "./AddUserRolePopup.module.css";

import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";

import { getAllusers } from "@/User-Role-Permission/services/permission-table/UserDataService";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
import { getRoles } from "@/User-Role-Permission/services/role/roleService";
import { AddUserRoleRequest, RoleAppResponse } from "@/User-Role-Permission/types/type";

import { addUserRoles } from "@/User-Role-Permission/services/user-role-permission-popup/add-user/addUserService";

import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";
import { getAppsByRoleIds } from "@/User-Role-Permission/services/app/appService";

import { showToaster } from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "@/User-Role-Permission/constants/toaster";

import AddUserRoleTable, { AssignmentRow, LocationFlags } from "./AddUserRoleTable";
import AddCheckBox, { getLocationId } from "./AddCheckBox";

interface AddUserRolePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
  // loctaion: DsSelectOption[];
}

interface UserCache {
  options: DsSelectOption[];
}

const POPUP_ID = "AddUserPopup";
const USER_PAGE_SIZE = 300;
const SEARCH_MIN_LENGTH = 2;
const SEARCH_DEBOUNCE = 400;

// Convert API users into dropdown options.
const mapUsersToOptions = (users: any[]): DsSelectOption[] => {
  return users.map((user) => {
    const employeeId = user.pLegacyInfo?.employeeId ?? "";
    const domainId = user.domainId ?? user.pLegacyInfo?.domainId ?? "";
    const departmentName = user.pLegacyInfo?.departmentName ?? "";

    const fullName = [user.firstName, user.middleName, user.lastName]
      .filter((name) => name?.trim())
      .join(" ");

    const userLabel = `${fullName}${employeeId ? ` (${employeeId})` : ""}`;

    return {
      label: userLabel,
      value: String(user.personId),
      secondaryLabel: [domainId, departmentName].filter(Boolean).join(" - "),
    };
  });
};

const AddUserRolePopup = ({ isOpen, onClose, onRefresh }: AddUserRolePopupProps) => {
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestId = useRef(0);
  const nextAssignmentId = useRef(1);

  // Cache the first 300 users.
  const usersCache = useRef<UserCache | null>(null);

  const [addUserOptions, setAddUserOptions] = useState<DsSelectOption[]>([]);
  const [addSelectedUser, setAddSelectedUser] = useState<DsSelectOption | undefined>();

  const [addRoleOptions, setAddRoleOptions] = useState<DsSelectOption[]>([]);
  const [addSelectedRole, setAddSelectedRole] = useState<DsSelectOption | undefined>();

  // App options must be an array because they are dropdown options.
  const [addAppOptions, setAddAppOptions] = useState<DsSelectOption[]>([]);
  const [assignmentRows, setAssignmentRows] = useState<AssignmentRow[]>([
    {
      id: 0,
      selectedApp: null,
      selectedUnits: [],
      locationFlags: {},
    },
  ]);

  const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);
  const [addUnitOptions, setAddUnitOptions] = useState<DsSelectOption[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Used only to reset the User dropdown after successful submission.
  const [userSelectKey, setUserSelectKey] = useState(0);
  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const organizationId = useOrganizationId();
  // OPEN CHECKBOX POPUP FOR THE CLICKED ROW
  const handleEditRow = useCallback((rowId: number) => {
    setEditingRowId(rowId);
    OpenPopup("AddCheckboxPopup");
  }, []);

  // SAVE CHECKBOX VALUES TO THE SAME ASSIGNMENT ROW
  const handleCheckboxSave = useCallback(
    (flags: Record<string, LocationFlags>) => {
      if (editingRowId === null) return;

      setAssignmentRows((rows) =>
        rows.map((row) =>
          row.id === editingRowId
            ? {
                ...row,
                locationFlags: flags,
              }
            : row
        )
      );
    },
    [editingRowId]
  );

  // CLOSE CHECKBOX POPUP
  const handleCheckboxClose = useCallback(() => {
    setEditingRowId(null);
  }, []);

  // FETCH ORGANIZATION UNITS
  const fetchOrganizationUnits = useCallback(async () => {
    if (organizationId === undefined) {
      setAddUnitOptions([]);

      setAssignmentRows((rows) =>
        rows.map((row) => ({
          ...row,
          selectedUnits: [],
        }))
      );

      return;
    }

    try {
      setAssignmentRows((rows) =>
        rows.map((row) => ({
          ...row,
          selectedUnits: [],
        }))
      );

      setAddUnitOptions([]);

      const response = await getOrganizationUnit(organizationId);

      const options: DsSelectOption[] = response.map((unit) => ({
        label: `${unit.organizationUnitName}-${unit.organizationUnitType}(${
          unit.organizationUnitSubType ? ` ${unit.organizationUnitSubType}` : ""
        })`,
        value: String(unit.organizationUnitId),
      }));

      setAddUnitOptions(options);
    } catch (error) {
      setAddUnitOptions([]);
      throw new Error(`Failed to fetch organization units: ${error}`);
    }
  }, [organizationId]);

  // FETCH FIRST 300 USERS
  const fetchAllUsers = useCallback(async () => {
    // Reuse cached users if already fetched.
    if (usersCache.current !== null) {
      setAddUserOptions(usersCache.current.options);
      return;
    }

    try {
      // No organizationId is sent.
      const response = await getAllusers({
        pageNumber: 1,
        pageSize: USER_PAGE_SIZE,
        status: "ACTV",
      });

      const options = mapUsersToOptions(response.items ?? []);

      usersCache.current = {
        options,
      };

      setAddUserOptions(options);
    } catch (error) {
      setAddUserOptions([]);
      throw new Error(`Failed to fetch users: ${error}`);
    }
  }, []);

  // USER SEARCH
  const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
    const searchTerm = (e.target as HTMLInputElement).value.trim();

    // Cancel the previous pending search.
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }

    // Invalidate previous API requests.
    const currentRequestId = ++searchRequestId.current;

    // Restore cached users for empty or one-character searches.
    if (searchTerm.length < SEARCH_MIN_LENGTH) {
      setAddUserOptions(usersCache.current?.options ?? []);
      return;
    }

    // Search the API after the debounce delay.
    searchTimer.current = setTimeout(async () => {
      try {
        // No organizationId is sent.
        const response = await getAllusers({
          searchTerm,
        });

        // Ignore outdated responses.
        if (currentRequestId !== searchRequestId.current) {
          return;
        }

        const userOptions = mapUsersToOptions(response.items ?? []);
        setAddUserOptions(userOptions);
      } catch (error) {
        if (currentRequestId === searchRequestId.current) {
          setAddUserOptions([]);
          console.error(`Failed to search users: ${error}`);
        }
      }
    }, SEARCH_DEBOUNCE);
  }, []);

  // ROLE CHANGE - FETCH APPS
  const handleRoleChange = async (selectedRole: DsSelectOption | undefined) => {
    setAddSelectedRole(selectedRole);

    // Clear previous role's apps and app selections.
    setAddAppOptions([]);

    setAssignmentRows((rows) =>
      rows.map((row) => ({
        ...row,
        selectedApp: null,
      }))
    );

    setRoleApps([]);

    if (!selectedRole || !organizationId) {
      return;
    }

    try {
      const roleIds = String(selectedRole.value)
        .split(",")
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0);

      if (roleIds.length === 0) {
        return;
      }

      const response = await getAppsByRoleIds(organizationId, roleIds);

      console.log("apps by roleIds", response);

      setRoleApps(response);

      const appOptions: DsSelectOption[] = response.map((app) => ({
        label: app.appName,
        value: String(app.appId),
      }));

      setAddAppOptions(appOptions);
    } catch (error) {
      setRoleApps([]);
      setAddAppOptions([]);
      throw new Error(`Failed to fetch apps for selected role: ${error}`);
    }
  };

  // FETCH ROLES
  const fetchRoles = useCallback(async () => {
    if (!organizationId) {
      setAddRoleOptions([]);
      return;
    }

    try {
      const data = await getRoles(organizationId);

      const options: DsSelectOption[] = data.map((role) => ({
        label: role.roleName,
        value: role.roleIds.map(String).join(","),
      }));

      setAddRoleOptions(options);
    } catch (error) {
      setAddRoleOptions([]);
      throw new Error(`Failed to fetch roles: ${error}`);
    }
  }, [organizationId]);

  // OPEN / CLOSE POPUP
  useEffect(() => {
    if (isOpen) {
      OpenPopup(POPUP_ID);

      void fetchAllUsers();

      if (organizationId !== undefined) {
        void fetchRoles();
        void fetchOrganizationUnits();
      } else {
        setAddRoleOptions([]);
        setAddUnitOptions([]);
      }
    } else {
      ClosePopup(POPUP_ID);
    }
  }, [isOpen, organizationId, fetchAllUsers, fetchRoles, fetchOrganizationUnits]);

  // CLEANUP PENDING SEARCH
  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      searchRequestId.current += 1;
    };
  }, []);

  // CLOSE POPUP
  const handlePopupClose = useCallback(() => {
    ClosePopup(POPUP_ID);

    // Clear selected User and Role.
    setAddSelectedUser(undefined);
    setAddSelectedRole(undefined);

    // Clear Apps.
    setAddAppOptions([]);
    setRoleApps([]);

    // Clear Organization Units.
    setAddUnitOptions([]);

    // Reset assignment rows to one empty row.
    setAssignmentRows([
      {
        id: 0,
        selectedApp: null,
        selectedUnits: [],
      },
    ]);

    // Reset next row ID.
    nextAssignmentId.current = 1;

    // Clear dropdown options.
    setAddUserOptions([]);
    setAddRoleOptions([]);

    // Reset pending search.
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }

    searchRequestId.current += 1;

    // Reset User dropdown component.
    setUserSelectKey((previous) => previous + 1);

    onClose();
  }, [onClose]);

  // SUBMIT USER ROLE ASSIGNMENTS
  const handleSubmit = useCallback(async () => {
    if (!addSelectedUser || !addSelectedRole) {
      return;
    }

    // Every row must have one App and at least one Organization Unit.
    const hasInvalidRow = assignmentRows.some(
      (row) => !row.selectedApp || row.selectedUnits.length === 0
    );

    if (hasInvalidRow) {
      return;
    }

    const assignments = assignmentRows.flatMap((row) => {
      if (!row.selectedApp) {
        return [];
      }

      // Find the existing RoleId using the selected AppId.
      const roleApp = roleApps.find((item) => item.appId === Number(row.selectedApp?.value));

      if (!roleApp) {
        return [];
      }

      // Assign the selected App's RoleId to every selected Unit.
      return row.selectedUnits.map((unit) => {
        const locationId = getLocationId(unit.value);
        const flags = row.locationFlags?.[locationId];

        return {
          roleId: roleApp.roleId,
          organizationUnitId: Number(locationId),
          isDefault: flags?.isDefault ?? false,
          isProfileVisible: flags?.isProfileVisible ?? false,
        };
      });
    });

    if (assignments.length === 0) {
      return;
    }

    const payload: AddUserRoleRequest = {
      userId: Number(addSelectedUser.value),
      assignments,
    };

    try {
      setIsSaving(true);

      const response = await addUserRoles(payload);

      if (!response || !response.success) {
        throw new Error(response?.message || "Failed to create user assignments.");
      }

      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: "User assignments created successfully.",
        type: "success",
        position: "top",
      });

      // Cancel any pending user search.
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      searchRequestId.current += 1;

      await onRefresh();

      handlePopupClose();
    } catch (error) {
      console.error("Failed to insert record:", error);

      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: error instanceof Error ? error.message : "Failed to create user assignment",
        type: "error",
        position: "top",
        duration: 3000,
      });
    } finally {
      setIsSaving(false);
    }
  }, [addSelectedUser, addSelectedRole, assignmentRows, roleApps, onRefresh, handlePopupClose]);

  // ADD ASSIGNMENT ROW
  const addAssignmentRow = useCallback((currentRowId: number) => {
    setAssignmentRows((rows) => {
      const currentIndex = rows.findIndex((row) => row.id === currentRowId);

      if (currentIndex === -1) {
        return rows;
      }

      const newRow: AssignmentRow = {
        id: nextAssignmentId.current++,
        selectedApp: null,
        selectedUnits: [],
      };

      // Insert the new row immediately after the clicked row.
      return [...rows.slice(0, currentIndex + 1), newRow, ...rows.slice(currentIndex + 1)];
    });
  }, []);

  // REMOVE ASSIGNMENT ROW
  const removeAssignmentRow = useCallback((rowId: number) => {
    setAssignmentRows((rows) => {
      if (rows.length <= 1) {
        return rows;
      }

      return rows.filter((row) => row.id !== rowId);
    });
  }, []);

  // UPDATE SELECTED APP FOR A ROW
  const handleAppChange = useCallback((rowId: number, selectedApp: DsSelectOption | undefined) => {
    setAssignmentRows((rows) =>
      rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              selectedApp: selectedApp ?? null,
            }
          : row
      )
    );
  }, []);

  // UPDATE SELECTED ORGANIZATION UNITS FOR A ROW
  const handleUnitsChange = useCallback((rowId: number, selectedUnits: DsSelectOption[]) => {
    setAssignmentRows((rows) =>
      rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              selectedUnits,
            }
          : row
      )
    );
  }, []);

  // SUBMIT BUTTON VALIDATION
  const isSubmitDisabled =
    isSaving ||
    !addSelectedUser ||
    !addSelectedRole ||
    assignmentRows.some((row) => !row.selectedApp || row.selectedUnits.length === 0);

  // JSX
  return (
    <DsPopup id={POPUP_ID} title="" size="large" position="center" onClose={handlePopupClose}>
      <div className={styles.addPopupContainer}>
        <div className={styles.addFieldSingleSelecteRow}>
          {/* USER DROPDOWN */}
          <div className={styles.addSingleSelectField}>
            <label className={styles.addSingleSelectLabel} htmlFor="AddUser">
              User
            </label>

            <DsSingleSelect
              key={userSelectKey}
              id="AddUser"
              label="Select User"
              placeholder="Select User"
              isRequired={true}
              isTypeSearchable={true}
              options={addUserOptions}
              selectedOption={addSelectedUser}
              setSelectOption={setAddSelectedUser}
              onChange={handleUserSearch}
            />
          </div>

          {/* ROLE DROPDOWN */}
          <div className={styles.addSingleSelectField}>
            <label className={styles.addSingleSelectLabel} htmlFor="AddRole">
              Role
            </label>

            <DsSingleSelect
              id="AddRole"
              label="Select Role"
              placeholder="Select Role"
              isRequired={true}
              isTypeSearchable={true}
              options={addRoleOptions}
              selectedOption={addSelectedRole}
              setSelectOption={handleRoleChange}
              disable={!addSelectedUser}
            />
          </div>
        </div>

        <p className={styles.addcontainerlabel}>Select Apps &amp; Locations</p>

        {/* ASSIGNMENT ROWS - BASELINE TABLE */}
        <div className={styles.assignmentSection}>
          {isOpen && (
            <AddUserRoleTable
              rows={assignmentRows}
              appOptions={addAppOptions}
              unitOptions={addUnitOptions}
              isAppDisabled={!addSelectedRole}
              isUnitDisabled={!addSelectedRole}
              onAppChange={handleAppChange}
              onUnitsChange={handleUnitsChange}
              onAddRow={addAssignmentRow}
              onRemoveRow={removeAssignmentRow}
              onEditRow={handleEditRow}
            />
          )}
        </div>
        <div>
          {(() => {
            const editingRow = assignmentRows.find((row) => row.id === editingRowId);

            return (
              <AddCheckBox
                isOpen={editingRow !== undefined}
                roleName={addSelectedRole?.label ?? ""}
                appName={editingRow?.selectedApp?.label ?? ""}
                locations={editingRow?.selectedUnits ?? []}
                locationFlags={editingRow?.locationFlags}
                onSave={handleCheckboxSave}
                onClose={handleCheckboxClose}
              />
            );
          })()}
        </div>

        {/* FOOTER */}
        <div className={styles.addFooterContainer}>
          <DsButton
            label={isSaving ? "Saving..." : "Submit"}
            buttonColor="btnPrimary"
            buttonViewStyle="btnContained"
            disable={isSubmitDisabled}
            onClick={handleSubmit}
          />
        </div>
      </div>
    </DsPopup>
  );
};

export default React.memo(AddUserRolePopup);
