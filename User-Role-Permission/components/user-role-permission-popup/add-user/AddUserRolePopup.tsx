"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import styles from "./AddUserRolePopup.module.css";

import DsSingleSelect, {
  DsSelectOption,
} from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";
import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import IconFactory from "@/lib/Elements/IconComponent";

import { getAllusers } from "@/User-Role-Permission/services/permission-table/UserDataService";
import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
import { getRoles } from "@/User-Role-Permission/services/role/roleService";
import { AddUserRoleRequest, RoleAppResponse } from "@/User-Role-Permission/types/type";

import {
  addUserRoles,
  getAppsByRoleIds,
} from "@/User-Role-Permission/services/user-role-permission-popup/add-user/addUserService";

import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";

interface AddUserRolePopupProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

interface AssignmentRow {
  id: number;
  selectedApps: DsSelectOption[];
  selectedUnits: DsSelectOption[];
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

  // Cache the first 300 users globally.
  const usersCache = useRef<UserCache | null>(null);

  const [addUserOptions, setAddUserOptions] = useState<DsSelectOption[]>([]);

  const [addSelectedUser, setAddSelectedUser] = useState<DsSelectOption | undefined>();

  const [addRoleOptions, setAddRoleOptions] = useState<DsSelectOption[]>([]);

  const [addSelectedRole, setAddSelectedRole] = useState<DsSelectOption | undefined>();

  const [addAppOptions, setAddAppOptions] = useState<DsSelectOption[]>([]);

  const [assignmentRows, setAssignmentRows] = useState<AssignmentRow[]>([
    {
      id: 0,
      selectedApps: [],
      selectedUnits: [],
    },
  ]);

  const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);

  const [addUnitOptions, setAddUnitOptions] = useState<DsSelectOption[]>([]);

  const [isSaving, setIsSaving] = useState(false);

  // Used only to reset the User dropdown after successful submission.
  const [userSelectKey, setUserSelectKey] = useState(0);

  const organizationId = useOrganizationId();

  console.log("OrganizationId:", organizationId);

  // --------------------------------------------------
  // FETCH ORGANIZATION UNITS
  // --------------------------------------------------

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

      console.log("Organization Units:", response);

      const options: DsSelectOption[] = response.map((unit) => ({
        label: `${unit.organizationUnitName}-${unit.organizationUnitType}(${unit.organizationUnitSubType})`,
        value: String(unit.organizationUnitId),
      }));

      setAddUnitOptions(options);
    } catch (error) {
      console.error("Error fetching Organization Units:", error);
      setAddUnitOptions([]);
    }
  }, [organizationId]);

  // --------------------------------------------------
  // FETCH FIRST 300 USERS
  // --------------------------------------------------

  const fetchAllUsers = useCallback(async () => {
    // Reuse the cached users if already fetched.
    if (usersCache.current !== null) {
      console.log("Using cached users:", usersCache.current.options.length);
      setAddUserOptions(usersCache.current.options);
      return;
    }

    try {
      console.log("Fetching first 300 users...");

      // No organizationId is sent.
      const response = await getAllusers({
        pageNumber: 1,
        pageSize: USER_PAGE_SIZE,
        status: "ACTV",
      });

      console.log("Users API response:", response);

      const options = mapUsersToOptions(response.items ?? []);

      console.log("users", options);
      // Save the complete result in cache.
      usersCache.current = {
        options,
      };

      setAddUserOptions(options);

      console.log("Users cached:", options.length);
    } catch (error) {
      console.error("Error fetching users:", error);
      setAddUserOptions([]);
    }
  }, []);

  // --------------------------------------------------
  // USER SEARCH
  // --------------------------------------------------

  const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
    const searchTerm = (e.target as HTMLInputElement).value.trim();

    console.log("Typed Search Term:", searchTerm);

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
        console.log("Sending Search Term:", searchTerm);

        // No organizationId is sent.
        const response = await getAllusers({
          searchTerm,
        });

        // Ignore outdated responses.
        if (currentRequestId !== searchRequestId.current) {
          return;
        }

        const userOptions = mapUsersToOptions(response.items ?? []);

        console.log("Search Results:", userOptions.length, userOptions);
        setAddUserOptions(userOptions);

        console.log("Search Results:", userOptions.length, userOptions);
      } catch (error) {
        if (currentRequestId === searchRequestId.current) {
          console.error("Error searching users:", error);
          setAddUserOptions([]);
        }
      }
    }, SEARCH_DEBOUNCE);
  }, []);

  // --------------------------------------------------
  // ROLE CHANGE - FETCH APPS
  // --------------------------------------------------

  const handleRoleChange = async (selectedRole: DsSelectOption | undefined) => {
    setAddSelectedRole(selectedRole);

    // Clear previous Role's Apps and selections.
    setAddAppOptions([]);

    setAssignmentRows((rows) =>
      rows.map((row) => ({
        ...row,
        selectedApps: [],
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

      console.log("Selected Role:", selectedRole.label);
      console.log("Selected Role IDs:", roleIds);

      const response = await getAppsByRoleIds(organizationId, roleIds);

      console.log("Apps related to selected Role:", response);

      setRoleApps(response);

      const appOptions: DsSelectOption[] = response.map((app) => ({
        label: app.appName,
        value: String(app.appId),
      }));

      setAddAppOptions(appOptions);
    } catch (error) {
      console.error("Error fetching Apps:", error);

      setRoleApps([]);
      setAddAppOptions([]);
    }
  };

  // --------------------------------------------------
  // FETCH ROLES
  // --------------------------------------------------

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

      console.log("Add Role Options:", options);
    } catch (error) {
      console.error("Error fetching roles:", error);
      setAddRoleOptions([]);
    }
  }, [organizationId]);

  // --------------------------------------------------
  // OPEN / CLOSE POPUP
  // --------------------------------------------------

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

  // --------------------------------------------------
  // CLEANUP PENDING SEARCH
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      searchRequestId.current += 1;
    };
  }, []);

  // --------------------------------------------------
  // CLOSE POPUP
  // --------------------------------------------------

  const handlePopupClose = useCallback(() => {
    // Close popup
    ClosePopup(POPUP_ID);

    // Clear selected User and Role
    setAddSelectedUser(undefined);
    setAddSelectedRole(undefined);

    // Clear Apps
    setAddAppOptions([]);
    setRoleApps([]);

    // Clear Organization Units
    setAddUnitOptions([]);

    // Reset assignment rows to one empty row
    setAssignmentRows([
      {
        id: 0,
        selectedApps: [],
        selectedUnits: [],
      },
    ]);

    // Reset next row ID
    nextAssignmentId.current = 1;

    // Clear dropdown options
    setAddUserOptions([]);
    setAddRoleOptions([]);

    // Reset pending search
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }

    searchRequestId.current += 1;

    // Reset User dropdown component
    setUserSelectKey((previous) => previous + 1);

    onClose();
  }, [onClose]);

  // --------------------------------------------------
  // SUBMIT USER ROLE ASSIGNMENTS
  // --------------------------------------------------

  const handleSubmit = useCallback(async () => {
    if (!addSelectedUser || !addSelectedRole) {
      return;
    }

    const hasInvalidRow = assignmentRows.some(
      (row) => row.selectedApps.length === 0 || row.selectedUnits.length === 0
    );

    if (hasInvalidRow) {
      return;
    }

    const assignments = assignmentRows.flatMap((row) =>
      row.selectedApps.flatMap((app) => {
        const roleApp = roleApps.find((item) => item.appId === Number(app.value));

        if (!roleApp) {
          return [];
        }

        // Every selected App is assigned to every selected Unit.
        return row.selectedUnits.map((unit) => ({
          roleId: roleApp.roleId,
          organizationUnitId: Number(unit.value),
          isDefault: false,
          isProfileVisible: false,
        }));
      })
    );

    if (assignments.length === 0) {
      return;
    }

    const payload: AddUserRoleRequest = {
      userId: Number(addSelectedUser.value),
      assignments,
    };

    console.log("Final Add User Role Permission Payload:", payload);

    try {
      setIsSaving(true);

      const response = await addUserRoles(payload);

      if (!response || !response.success) {
        throw new Error("Failed to insert record. Response was unsuccessful.");
        return;
      }
      console.log("Inserted data response:", response);

      await onRefresh(); // Call the onRefresh callback to refresh the parent component

      // Cancel any pending user search.
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
        searchTimer.current = null;
      }

      searchRequestId.current += 1;

      handlePopupClose();
    } catch (error) {
      console.error("Failed to insert record:", error);
    } finally {
      setIsSaving(false);
    }
  }, [addSelectedUser, addSelectedRole, assignmentRows, roleApps, handlePopupClose]);

  // --------------------------------------------------
  // ADD ASSIGNMENT ROW
  // --------------------------------------------------

  const addAssignmentRow = useCallback((currentRowId: number) => {
    setAssignmentRows((rows) => {
      const currentIndex = rows.findIndex((row) => row.id === currentRowId);

      if (currentIndex === -1) {
        return rows;
      }

      const newRow: AssignmentRow = {
        id: nextAssignmentId.current++,
        selectedApps: [],
        selectedUnits: [],
      };

      return [...rows.slice(0, currentIndex + 1), newRow, ...rows.slice(currentIndex + 1)];
    });
  }, []);

  // --------------------------------------------------
  // REMOVE ASSIGNMENT ROW
  // --------------------------------------------------

  const removeAssignmentRow = useCallback((rowId: number) => {
    setAssignmentRows((rows) => {
      if (rows.length <= 1) {
        return rows;
      }

      return rows.filter((row) => row.id !== rowId);
    });
  }, []);

  // --------------------------------------------------
  // SUBMIT BUTTON VALIDATION
  // --------------------------------------------------

  const isSubmitDisabled =
    isSaving ||
    !addSelectedUser ||
    !addSelectedRole ||
    assignmentRows.some((row) => row.selectedApps.length === 0 || row.selectedUnits.length === 0);

  // --------------------------------------------------
  // JSX
  // --------------------------------------------------

  return (
    <DsPopup id={POPUP_ID} title="Add" size="large" position="center" onClose={handlePopupClose}>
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

        <p className={styles.addcontainerlabel}>Select Apps &amp; Loactions</p>

        {/* ASSIGNMENT ROWS */}

        <div className={styles.assignmentSection}>
          {assignmentRows.map((row) => (
            <div className={styles.addFieldMultiSelectRow} key={row.id}>
              {/* APPS */}

              <div className={styles.addFieldContainer}>
                <DsMultiSelect
                  id={`AddApps-${row.id}`}
                  label="App"
                  placeholder="Select Apps"
                  isRequired={true}
                  isTypeSearchable={true}
                  options={addAppOptions}
                  selectedOptions={row.selectedApps}
                  setSelectOptions={(selectedApps) =>
                    setAssignmentRows((rows) =>
                      rows.map((currentRow) =>
                        currentRow.id === row.id
                          ? {
                              ...currentRow,
                              selectedApps,
                            }
                          : currentRow
                      )
                    )
                  }
                  isOptionMultiLine={true}
                  disable={!addSelectedRole}
                />
              </div>

              {/* ORGANIZATION UNITS */}

              <div className={styles.addFieldContainer}>
                <DsMultiSelect
                  id={`AddOrganizationUnit-${row.id}`}
                  label="Organization Unit"
                  placeholder="Select Organization Units"
                  isRequired={true}
                  isTypeSearchable={true}
                  isOptionMultiLine={true}
                  options={addUnitOptions}
                  selectedOptions={row.selectedUnits}
                  setSelectOptions={(selectedUnits) =>
                    setAssignmentRows((rows) =>
                      rows.map((currentRow) =>
                        currentRow.id === row.id
                          ? {
                              ...currentRow,
                              selectedUnits,
                            }
                          : currentRow
                      )
                    )
                  }
                  disable={!addSelectedRole}
                />
              </div>

              {/* ADD / REMOVE ROW */}

              <div className={styles.assignmentActions}>
                <button
                  type="button"
                  className={styles.addIcon}
                  aria-label={`Add row after row ${row.id}`}
                  onClick={() => addAssignmentRow(row.id)}
                  title="Add row"
                  disabled={row.selectedApps.length === 0 || row.selectedUnits.length === 0}
                >
                  <IconFactory name="add" />
                </button>

                <button
                  type="button"
                  className={styles.removeIcon}
                  aria-label={`Remove row ${row.id}`}
                  onClick={() => removeAssignmentRow(row.id)}
                  disabled={assignmentRows.length === 1}
                  title="Remove row"
                >
                  <IconFactory name="trash" />
                </button>
              </div>
            </div>
          ))}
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

export default AddUserRolePopup;
