// "use client";

// import { useCallback, useEffect, useRef, useState } from "react";

// import styles from "./AddUserRolePopup.module.css";
// import DsSingleSelect, {
//   DsSelectOption,
// } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
// import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
// import DsMultiSelect from "@/lib/Elements/DsComponents/DsSelect/DsMultiSelect";
// import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
// import IconFactory from "@/lib/Elements/IconComponent";
// import { getAllusers } from "@/User-Role-Permission/services/permission-table/UserDataService";
// import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";
// import { getRoles } from "@/User-Role-Permission/services/role/roleService";
// import { AddUserRoleRequest, RoleAppResponse } from "@/User-Role-Permission/types/type";
// import {
//   addUserRoles,
//   getAppsByRoleIds,
// } from "@/User-Role-Permission/services/user-role-permission-popup/add-user/addUserService";
// import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";

// interface AddUserRolePopupProps {
//   isOpen: boolean;
//   onClose: () => void;
// }

// interface AssignmentRow {
//   id: number;
//   selectedApps: DsSelectOption[];
//   selectedUnits: DsSelectOption[];
// }

// const POPUP_ID = "AddUserPopup";

// const AddUserRolePopup = ({ isOpen, onClose }: AddUserRolePopupProps) => {
//   const nextAssignmentId = useRef(1);
//   const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

//   const usersCache = useRef<DsSelectOption[] | null>(null);

//   const [addUserOptions, setAddUserOptions] = useState<DsSelectOption[]>([]);
//   const [addSelectedUser, setAddSelectedUser] = useState<DsSelectOption | undefined>();

//   const [addRoleOptions, setAddRoleOptions] = useState<DsSelectOption[]>([]);
//   const [addSelectedRole, setAddSelectedRole] = useState<DsSelectOption | undefined>();

//   const [addAppOptions, setAddAppOptions] = useState<DsSelectOption[]>([]);
//   const [assignmentRows, setAssignmentRows] = useState<AssignmentRow[]>([
//     { id: 0, selectedApps: [], selectedUnits: [] },
//   ]);

//   const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);
//   const [addUnitOptions, setAddUnitOptions] = useState<DsSelectOption[]>([]);

//   const [isSaving, setIsSaving] = useState(false);

//   const [userSelectKey, setUserSelectKey] = useState(0);

//   // Get organization Id fetching roles
//   const organizationId = useOrganizationId();

//   console.log("OrganiozationId", organizationId);

//   const fetchOrganizationUnits = useCallback(async () => {
//     if (organizationId === undefined) {
//       setAddUnitOptions([]);
//       setAssignmentRows((rows) => rows.map((row) => ({ ...row, selectedUnits: [] })));
//       return;
//     }

//     try {
//       // Clear previous organization's selections.
//       setAssignmentRows((rows) => rows.map((row) => ({ ...row, selectedUnits: [] })));
//       setAddUnitOptions([]);

//       const response = await getOrganizationUnit(organizationId);

//       console.log("Organization Units:", response);

//       const options: DsSelectOption[] = response.map((unit) => ({
//         label: `${unit.organizationUnitName}-${unit.organizationUnitType}(${unit.organizationUnitSubType})`,
//         value: String(unit.organizationUnitId),
//       }));

//       setAddUnitOptions(options);
//     } catch (error) {
//       console.error("Error fetching Organization Units:", error);
//       setAddUnitOptions([]);
//     } finally {
//     }
//   }, [organizationId]);

//   const handleRoleChange = async (selectedRole: DsSelectOption | undefined) => {
//     setAddSelectedRole(selectedRole);

//     // Clear previous Role's Apps and selections.
//     setAddAppOptions([]);
//     setAssignmentRows((rows) => rows.map((row) => ({ ...row, selectedApps: [] })));
//     setRoleApps([]);

//     if (!selectedRole || !organizationId) {
//       return;
//     }

//     try {
//       // Extract Role IDs from the selected Role.
//       const roleIds = String(selectedRole.value)
//         .split(",")
//         .map((id) => Number(id))
//         .filter((id) => Number.isFinite(id) && id > 0);

//       if (roleIds.length === 0) {
//         return;
//       }

//       console.log("Selected Role:", selectedRole.label);
//       console.log("Selected Role IDs:", roleIds);

//       // Fetch Apps related to selected Role IDs.
//       const response = await getAppsByRoleIds(organizationId, roleIds);

//       console.log("Apps related to selected Role:", response);

//       setRoleApps(response);

//       // Convert API response into dropdown options.
//       const appOptions: DsSelectOption[] = response.map((app) => ({
//         label: app.appName,
//         value: String(app.appId),
//       }));

//       setAddAppOptions(appOptions);
//     } catch (error) {
//       console.error("Error fetching Apps:", error);
//       setRoleApps([]);
//       setAddAppOptions([]);
//     } finally {
//     }
//   };

//   const fetchRoles = useCallback(async () => {
//     if (!organizationId) {
//       setAddRoleOptions([]);
//       return;
//     }

//     try {
//       const data = await getRoles(organizationId);
//       const options: DsSelectOption[] = data.map((role) => ({
//         label: role.roleName,
//         value: role.roleIds.map(String).join(","),
//       }));

//       setAddRoleOptions(options);

//       console.log("Add Role Options:", options);
//     } catch (error) {
//       console.error("Error fetching roles:", error);
//       setAddRoleOptions([]);
//     }
//   }, [organizationId]);

//   // fetch all users
//   const fetchAllUsers = useCallback(async () => {
//     // 1. Reuse cached data.
//     if (usersCache.current !== null) {
//       setAddUserOptions(usersCache.current);
//       return;
//     }
//     try {
//       const response = await getAllusers({
//         organizationId,
//         pageNumber: 1,
//         pageSize: 300,
//       });

//       console.log("300 users ", response);
//       const options: DsSelectOption[] = (response.items ?? []).map((user) => {
//         const employeeId = user.pLegacyInfo.employeeId;
//         const domainId = user.pLegacyInfo.domainId;

//         const fullName = [user.firstName, user.middleName, user.lastName]
//           .filter((name) => name?.trim())
//           .join(" ");

//         return {
//           label: `${fullName} (${employeeId ?? ""})`,
//           value: String(user.personId),
//         };
//       });

//       // Store the result in cache.
//       usersCache.current = options;
//       setAddUserOptions(options);
//     } catch (error) {
//       console.error("Error fetching users:", error);
//     } finally {
//     }
//   }, [organizationId]);

//   const handleUserDropdownReset = useCallback(() => {
//     if (usersCache.current !== null) {
//       setAddUserOptions(usersCache.current);
//     }

//     setUserSelectKey((prev) => prev + 1);
//   }, []);

//   // const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
//   //   const searchTerm = (e.target as HTMLInputElement).value.trim();

//   //   if (searchTimer.current) {
//   //     clearTimeout(searchTimer.current);
//   //   }

//   //   if (searchTerm.length < 2) {
//   //     setAddUserOptions([]);
//   //     return;
//   //   }

//   //   searchTimer.current = setTimeout(async () => {
//   //     try {
//   //       const response = await getAllusers({ searchTerm });

//   //       const userOptions: DsSelectOption[] = (response.items ?? []).map((user) => ({
//   //         label: [user.firstName, user.middleName, user.lastName].filter(Boolean).join(" "),
//   //         value: String(user.personId),
//   //       }));

//   //       setAddUserOptions(userOptions);
//   //     } catch (error) {
//   //       setAddUserOptions([]);
//   //       console.error("Error searching users:", error);
//   //       setAddUserOptions([]);
//   //     }
//   //   }, 300);
//   // }, []);

//   // Open or close popup when parent state changes

//   const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
//     const searchTerm = (e.target as HTMLInputElement).value.trim();

//     console.log("Typed Search Term:", searchTerm);

//     if (searchTimer.current) {
//       clearTimeout(searchTimer.current);
//     }

//     if (searchTerm.length < 2) {
//       setAddUserOptions([]);
//       return;
//     }

//     searchTimer.current = setTimeout(async () => {
//       try {
//         console.log("Sending Search Term:", searchTerm);

//         const response = await getAllusers({ searchTerm });

//         const userOptions: DsSelectOption[] = (response.items ?? []).map((user) => {
//           const fullName = [user.firstName, user.middleName, user.lastName]
//             .filter(Boolean)
//             .join(" ");

//           const employeeId = user.pLegacyInfo?.employeeId ?? "";
//           const domainId = user.domainId ?? user.pLegacyInfo?.domainId ?? "";
//           const departmentName = user.pLegacyInfo?.departmentName ?? "";

//           return {
//             label: `${fullName} (${employeeId})
//                     ${domainId} ${departmentName}`,
//             value: String(user.personId),
//             dropdownLabel: fullName,
//           };
//         });

//         setAddUserOptions(userOptions);
//       } catch (error) {
//         console.error("Error searching users:", error);
//         setAddUserOptions([]);
//       }
//     }, 500);
//   }, []);

//   useEffect(() => {
//     if (isOpen) {
//       OpenPopup(POPUP_ID);
//       // Fetch
//       if (organizationId !== undefined) {
//         void fetchAllUsers();
//         void fetchRoles();

//         // Fetch Organization Units
//         void fetchOrganizationUnits();
//       } else {
//         setAddRoleOptions([]);
//         setAddUnitOptions([]);
//       }
//     } else {
//       ClosePopup(POPUP_ID);
//     }
//   }, [isOpen, organizationId, fetchAllUsers, fetchRoles, fetchOrganizationUnits]);

//   const handlePopupClose = () => {
//     ClosePopup(POPUP_ID);
//     onClose();
//   };

//   const handleSubmit = useCallback(async () => {
//     if (!addSelectedUser || !addSelectedRole) {
//       return;
//     }
//     // Step 3: Validate every App-Organization Unit pair

//     const hasInvalidRow = assignmentRows.some(
//       (row) => row.selectedApps.length === 0 || row.selectedUnits.length === 0
//     );

//     if (hasInvalidRow) {
//       return;
//     }

//     // Step 4: Generate assignments
//     const assignments = assignmentRows.flatMap((row) =>
//       row.selectedApps.flatMap((app) => {
//         // Find the RoleId associated with this App
//         const roleApp = roleApps.find((item) => item.appId === Number(app.value));

//         if (!roleApp) {
//           return [];
//         }

//         // Every selected App is assigned to every selected Unit
//         return row.selectedUnits.map((unit) => ({
//           roleId: roleApp.roleId,
//           organizationUnitId: Number(unit.value),
//           isDefault: false,
//           isProfileVisible: false,
//         }));
//       })
//     );

//     // Step 5: Check whether all Apps have a matching RoleId
//     if (assignments.length === 0) {
//       return;
//     }

//     // Step 6: Create final payload
//     const payload: AddUserRoleRequest = {
//       userId: Number(addSelectedUser.value),
//       assignments,
//     };

//     console.log("Final Add User Role Permission Payload:", payload);

//     // POST API implementation
//     try {
//       setIsSaving(true);

//       const Record = await addUserRoles(payload);

//       // close popup when  save data
//       handlePopupClose();

//       setAddSelectedUser(undefined);
//       setAddSelectedRole(undefined);
//       setAssignmentRows([{ id: 0, selectedApps: [], selectedUnits: [] }]);
//       setAddAppOptions([]);
//       setRoleApps([]);

//       console.log("Inserted data response", Record);
//     } catch (error) {
//       console.log("failed to insert record");
//     } finally {
//       setIsSaving(false);
//     }
//   }, [addSelectedUser, addSelectedRole, assignmentRows, roleApps, handlePopupClose]);

//   const addAssignmentRow = () => {
//     const id = nextAssignmentId.current;
//     nextAssignmentId.current += 1;
//     setAssignmentRows((rows) => [...rows, { id, selectedApps: [], selectedUnits: [] }]);
//   };

//   const removeAssignmentRow = () => {
//     setAssignmentRows((rows) => {
//       if (rows.length === 1) {
//         return rows;
//       }

//       const updatedRows = [...rows];
//       updatedRows.pop();
//       return updatedRows;
//     });
//   };

//   const isSubmitDisabled =
//     isSaving ||
//     !addSelectedUser ||
//     !addSelectedRole ||
//     assignmentRows.some((row) => row.selectedApps.length === 0 || row.selectedUnits.length === 0);

//   return (
//     <DsPopup id={POPUP_ID} title="Add" size="large" position="center" onClose={handlePopupClose}>
//       <div className={styles.addPopupContainer}>
//         <div className={styles.addFieldSingleSelecteRow}>
//           <div className={styles.addSingleSelectField}>
//             <label className={styles.addSingleSelectLabel} htmlFor="AddUser">
//               User
//             </label>
//             <DsSingleSelect
//               key={userSelectKey}
//               id="AddUser"
//               label="Select User"
//               placeholder="Select User"
//               isRequired={true}
//               isTypeSearchable={true}
//               options={addUserOptions}
//               selectedOption={addSelectedUser}
//               setSelectOption={setAddSelectedUser}
//               onChange={handleUserSearch}
//               onClick={handleUserDropdownReset}
//             />
//           </div>

//           <div className={styles.addSingleSelectField}>
//             <label className={styles.addSingleSelectLabel} htmlFor="AddRole">
//               Role
//             </label>
//             <DsSingleSelect
//               id="AddRole"
//               label="Select Role"
//               placeholder="Select Role"
//               isRequired={true}
//               isTypeSearchable={true}
//               options={addRoleOptions}
//               selectedOption={addSelectedRole}
//               setSelectOption={handleRoleChange}

//               disable={!addSelectedUser}
//             />
//           </div>
//         </div>

//         <div className={styles.assignmentActions}>
//           <button
//             type="button"
//             className={styles.addIcon}
//             aria-label="Add"
//             onClick={addAssignmentRow}
//           >
//             <IconFactory name="add" />
//           </button>
//           <button
//             type="button"
//             className={styles.removeIcon}
//             aria-label="Remove"
//             onClick={removeAssignmentRow}
//             disabled={assignmentRows.length === 1}
//           >
//             −
//           </button>
//         </div>
//         <p className={styles.addcontainerlabel}>Select Apps & Loactions</p>
//         <div className={styles.assignmentSection}>
//           {assignmentRows.map((row) => (
//             <div className={styles.addFieldMultiSelectRow} key={row.id}>
//               <div className={styles.addFieldContainer}>
//                 <DsMultiSelect
//                   id={`AddApps-${row.id}`}
//                   label="App"
//                   placeholder="Select Apps"
//                   isRequired={true}
//                   isTypeSearchable={true}
//                   options={addAppOptions}
//                   selectedOptions={row.selectedApps}
//                   setSelectOptions={(selectedApps) =>
//                     setAssignmentRows((rows) =>
//                       rows.map((currentRow) =>
//                         currentRow.id === row.id ? { ...currentRow, selectedApps } : currentRow
//                       )
//                     )
//                   }
//                   isOptionMultiLine={true}
//                   disable={!addSelectedRole}
//                 />
//               </div>

//               <div className={styles.addFieldContainer}>
//                 <DsMultiSelect
//                   id={`AddOrganizationUnit-${row.id}`}
//                   label="Organization Unit"
//                   placeholder="Select Organization Units"
//                   isRequired={true}
//                   isTypeSearchable={true}
//                   isOptionMultiLine={true}
//                   options={addUnitOptions}
//                   selectedOptions={row.selectedUnits}
//                   setSelectOptions={(selectedUnits) =>
//                     setAssignmentRows((rows) =>
//                       rows.map((currentRow) =>
//                         currentRow.id === row.id ? { ...currentRow, selectedUnits } : currentRow
//                       )
//                     )
//                   }
//                   disable={!addSelectedRole}
//                 />
//               </div>
//             </div>
//           ))}
//         </div>
//         <div className={styles.addFooterContainer}>
//           <DsButton
//             label={isSaving ? "Saving..." : "Submit"}
//             buttonColor="btnPrimary"
//             buttonViewStyle="btnContained"
//             disable={isSubmitDisabled}
//             onClick={handleSubmit}
//           />
//         </div>
//       </div>
//     </DsPopup>
//   );
// };

// export default AddUserRolePopup;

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
}

interface AssignmentRow {
  id: number;
  selectedApps: DsSelectOption[];
  selectedUnits: DsSelectOption[];
}

interface UserCache {
  organizationId: string;
  options: DsSelectOption[];
}

const POPUP_ID = "AddUserPopup";

const AddUserRolePopup = ({ isOpen, onClose }: AddUserRolePopupProps) => {
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestId = useRef(0);
  const nextAssignmentId = useRef(1);

  // Cache users separately for each organization.
  const usersCache = useRef<UserCache | null>(null);

  // Used to identify when the User input needs to be restored.
  const shouldRefocusUserInput = useRef(false);

  const [addUserOptions, setAddUserOptions] = useState<DsSelectOption[]>([]);
  const [addSelectedUser, setAddSelectedUser] = useState<DsSelectOption | undefined>();

  const [addRoleOptions, setAddRoleOptions] = useState<DsSelectOption[]>([]);
  const [addSelectedRole, setAddSelectedRole] = useState<DsSelectOption | undefined>();

  const [addAppOptions, setAddAppOptions] = useState<DsSelectOption[]>([]);

  const [assignmentRows, setAssignmentRows] = useState<AssignmentRow[]>([
    { id: 0, selectedApps: [], selectedUnits: [] },
  ]);

  const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);
  const [addUnitOptions, setAddUnitOptions] = useState<DsSelectOption[]>([]);

  const [isSaving, setIsSaving] = useState(false);
  const [userSelectKey, setUserSelectKey] = useState(0);

  const organizationId = useOrganizationId();

  const organizationCacheKey = String(organizationId ?? "");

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
  // FETCH ALL USERS - FIRST 300 USERS
  // --------------------------------------------------

  const fetchAllUsers = useCallback(async () => {
    if (organizationId === undefined) {
      return;
    }

    // Reuse cached users if the organization is unchanged.
    if (usersCache.current !== null && usersCache.current.organizationId === organizationCacheKey) {
      console.log("Using cached users:", usersCache.current.options.length);

      setAddUserOptions(usersCache.current.options);
      return;
    }

    try {
      console.log("Fetching first 300 users...");

      const response = await getAllusers({
        pageNumber: 1,
        pageSize: 300,
      });

      console.log("300 users:", response);

      const options: DsSelectOption[] = (response.items ?? [])
        .map((user) => {
          const employeeId = user.pLegacyInfo?.employeeId ?? "";
          const domainId = user.domainId ?? user.pLegacyInfo?.domainId ?? "";
          const departmentName = user.pLegacyInfo?.departmentName ?? "";

          const fullName = [user.firstName, user.middleName, user.lastName]
            .filter((name) => name?.trim())
            .join(" ");

          return {
            label: `${fullName}${employeeId ? ` (${employeeId})` : ""}`,
            value: String(user.personId),
            secondaryLabel: [domainId, departmentName].filter(Boolean).join(" - "),
          };
        })
        .sort((first, second) =>
          String(first.dropdownLabel ?? first.label).localeCompare(
            String(second.dropdownLabel ?? second.label),
            undefined,
            { sensitivity: "base" }
          )
        );

      // Save the full user list in cache.
      usersCache.current = {
        organizationId: organizationCacheKey,
        options,
      };

      setAddUserOptions(options);

      console.log("Users cached:", options.length);
    } catch (error) {
      console.error("Error fetching users:", error);
      setAddUserOptions([]);
    }
  }, [organizationCacheKey]);

  // --------------------------------------------------
  // RESET USER DROPDOWN
  // --------------------------------------------------

  const handleUserDropdownReset = useCallback(() => {
    // Cancel any pending search.
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }

    // Ignore any older search response.
    searchRequestId.current += 1;

    // Restore the complete cached user list.
    if (usersCache.current !== null && usersCache.current.organizationId === organizationCacheKey) {
      setAddUserOptions(usersCache.current.options);
    }

    // Remount DsSingleSelect to reset its internal search text.
    shouldRefocusUserInput.current = true;
    setUserSelectKey((previous) => previous + 1);
  }, [organizationCacheKey]);

  // After remounting, focus the new input.
  // DsSingleSelect handles opening its dropdown on focus.
  useEffect(() => {
    if (!shouldRefocusUserInput.current) {
      return;
    }

    shouldRefocusUserInput.current = false;

    const input = document.getElementById("AddUser") as HTMLInputElement | null;

    input?.focus();
  }, [userSelectKey]);

  // --------------------------------------------------
  // USER SEARCH
  // --------------------------------------------------

  const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
    const searchTerm = (e.target as HTMLInputElement).value.trim();

    console.log("Typed Search Term:", searchTerm);

    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }

    // Invalidate older requests.
    const currentRequestId = ++searchRequestId.current;

    if (searchTerm.length < 2) {
      setAddUserOptions([]);
      return;
    }

    searchTimer.current = setTimeout(async () => {
      try {
        console.log("Sending Search Term:", searchTerm);

        const response = await getAllusers({
          searchTerm,
        });

        // Do not display an outdated response.
        if (currentRequestId !== searchRequestId.current) {
          return;
        }

        const userOptions: DsSelectOption[] = (response.items ?? [])
          .map((user) => {
            const fullName = [user.firstName, user.middleName, user.lastName]
              .filter(Boolean)
              .join(" ");

            const employeeId = user.pLegacyInfo?.employeeId ?? "";

            const domainId = user.domainId ?? user.pLegacyInfo?.domainId ?? "";

            const departmentName = user.pLegacyInfo?.departmentName ?? "";

            return {
              label: `${fullName}${employeeId ? ` (${employeeId})` : ""}`,
              value: String(user.personId),
              secondaryLabel: [domainId, departmentName].filter(Boolean).join(" - "),
            };
          })
          .sort((first, second) =>
            String(first.dropdownLabel ?? first.label).localeCompare(
              String(second.dropdownLabel ?? second.label),
              undefined,
              { sensitivity: "base" }
            )
          );

        setAddUserOptions(userOptions);

        console.log("Search Results:", userOptions);
      } catch (error) {
        if (currentRequestId === searchRequestId.current) {
          console.error("Error searching users:", error);
          setAddUserOptions([]);
        }
      }
    }, 500);
  }, []);

  // --------------------------------------------------
  // USER INPUT CLICK HANDLER
  // --------------------------------------------------

  const handleUserWrapperClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;

      // Only handle clicks on the User input.
      if (target.id !== "AddUser") {
        return;
      }

      // First click is handled by DsSingleSelect itself.
      // This handles another click when the input is already focused.
      if (document.activeElement === target) {
        console.log("User input clicked again. Restoring full list.");

        handleUserDropdownReset();
      }
    },
    [handleUserDropdownReset]
  );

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

      if (organizationId !== undefined) {
        void fetchAllUsers();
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

  // Clean up pending searches.
  useEffect(() => {
    return () => {
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }

      searchRequestId.current += 1;
    };
  }, []);

  // --------------------------------------------------
  // CLOSE POPUP
  // --------------------------------------------------

  const handlePopupClose = useCallback(() => {
    ClosePopup(POPUP_ID);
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

      const record = await addUserRoles(payload);

      console.log("Inserted data response:", record);

      handlePopupClose();

      setAddSelectedUser(undefined);
      setAddSelectedRole(undefined);

      setAssignmentRows([
        {
          id: 0,
          selectedApps: [],
          selectedUnits: [],
        },
      ]);

      setAddAppOptions([]);
      setRoleApps([]);
      setUserSelectKey((previous) => previous + 1);
    } catch (error) {
      console.error("Failed to insert record:", error);
    } finally {
      setIsSaving(false);
    }
  }, [addSelectedUser, addSelectedRole, assignmentRows, roleApps, handlePopupClose]);

  // --------------------------------------------------
  // ADD / REMOVE ASSIGNMENT ROW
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
          <div
            className={styles.addSingleSelectField}
            onClickCapture={handleUserWrapperClickCapture}
          >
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

              <div className={styles.assignmentActions}>
                <button
                  type="button"
                  className={styles.addIcon}
                  aria-label={`Add row after row ${row.id}`}
                  onClick={() => addAssignmentRow(row.id)}
                  title="Add row"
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
