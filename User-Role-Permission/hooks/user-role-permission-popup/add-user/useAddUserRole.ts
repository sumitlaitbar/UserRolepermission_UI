import { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";
import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import type {
  AddUserRoleRequest,
  AssignmentRow,
  LocationFlags,
  UserCache,
} from "@/User-Role-Permission/types/add-user/addUserRole.types";
import { useCallback, useEffect, useRef, useState } from "react"
import { getOrganizationUnit } from "@/User-Role-Permission/services/permission-table/OrganizationUnitService";
import { getAllusers } from "@/User-Role-Permission/services/permission-table/UserDataService";
import { POPUP_ID, SEARCH_DEBOUNCE, SEARCH_MIN_LENGTH, USER_PAGE_SIZE } from "@/User-Role-Permission/constants/addUserConstant";
import { getLocationId, mapUsersToOptions } from "@/User-Role-Permission/utils/add-user/addUserRole.helpers";
import { getAppsByRoleIds } from "@/User-Role-Permission/services/app/appService";
import { getRoles } from "@/User-Role-Permission/services/role/roleService";
import { showToaster } from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import { addUserRoles } from "@/User-Role-Permission/services/user-role-permission-popup/add-user/addUserService";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "@/User-Role-Permission/constants/toaster";
import { RoleAppResponse } from "@/User-Role-Permission/types/type";
import { getUsers } from "@/User-Role-Permission/services/search-by-user/searchUserService";
import { error } from "console";

export const useAddUserRole = (
  organizationId: number | undefined,
  onClose: () => void,
  onRefresh: () => void
) => {
  const searchRequestId = useRef(0);
  const nextAssignmentId = useRef(1);
      
     const searchController = useRef<AbortController | null>(null);
  
      const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
       // Cache the first 300 users.
       const usersCache = useRef<UserCache | null>(null);
     
       const [addUserOptions, setAddUserOptions] = useState<DsSelectOption[]>([]);
       const [addSelectedUsers, setAddSelectedUsers] = useState<DsSelectOption[] | undefined>([]);
     
       const [addRoleOptions, setAddRoleOptions] = useState<DsSelectOption[]>([]);
       const [addSelectedRole, setAddSelectedRole] = useState<DsSelectOption | undefined>();
       const[isDirty,setIsDirty]=useState(false);
       const[isSaved,setIsSaved]=useState(false);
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
             setIsDirty(true)
           },
           [editingRowId]
          );
         // CLOSE CHECKBOX POPUP
    const handleCheckboxClose = useCallback(() => {
           setEditingRowId(null);
         }, []);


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
    locationFlags: {},
};

      // Insert the new row immediately after the clicked row.
      return [...rows.slice(0, currentIndex + 1), newRow, ...rows.slice(currentIndex + 1)];
    });

    setIsDirty(true)
  }, []);

  // REMOVE ASSIGNMENT ROW
  const removeAssignmentRow = useCallback((rowId: number) => {
    setAssignmentRows((rows) => {
      if (rows.length <= 1) {
        return rows;
      }

      return rows.filter((row) => row.id !== rowId);
    });

    setIsDirty(true)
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
    setIsDirty(true)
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
    setIsDirty(true)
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

      const options: DsSelectOption[] = (response ?? []).map((unit) => ({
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
      
      const response = await getAllusers({
        organizationId: organizationId,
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
  }, [organizationId]);

  // USER SEARCH
  const handleUserSearch = useCallback((e: React.FormEvent<HTMLElement>) => {
    const searchTerm = (e.target as HTMLInputElement).value.trim();
   
    // Cancel the previous pending search.
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
      searchTimer.current = null;
    }

    searchController.current?.abort(); // Abort any previous request`
    searchController.current=null;
    

    // Invalidate previous API requests.
    const currentRequestId = ++searchRequestId.current;

    // Restore cached users for empty or one-character searches.
    if (searchTerm.length <= SEARCH_MIN_LENGTH) {
      setAddUserOptions(usersCache.current?.options ?? []);
      return;
    }

    // Search the API after the debounce delay.
    searchTimer.current = setTimeout(async () => {

      const controller = new AbortController();
      searchController.current = controller;

      try {
   
        const response = await getUsers({
          searchTerm,  
          organizationId: organizationId ,
          signal: controller.signal,
        });

        // Ignore outdated responses.
        if (currentRequestId !== searchRequestId.current) {
          return;
        }

        const userOptions = mapUsersToOptions(response.items ?? []);
  
        setAddUserOptions(userOptions);
      } catch(error) {
         if(error instanceof Error && error.name === "AbortError"){
          return;
         }

        if (currentRequestId === searchRequestId.current) {
                setAddSelectedUsers(undefined);
                return;
        }   
      }
      finally {
        if(searchController.current === controller){
        searchController.current = null;  
        }
      }
    }, SEARCH_DEBOUNCE);
  }, [organizationId]);

  useEffect(() => {
  return () => {
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }

    searchController.current?.abort();
  };
}, []);

  // ROLE CHANGE - FETCH APPS
  const handleRoleChange =  useCallback(async(selectedRole: DsSelectOption | undefined) => {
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
    setIsDirty(true)
    if (!selectedRole || organizationId===undefined) {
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
     
      setRoleApps(response ?? []);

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
  },[organizationId]);

  // FETCH ROLES
  const fetchRoles = useCallback(async () => {
    if (organizationId===undefined) {
      setAddRoleOptions([]);
      return;
    }

    try {
      const data = await getRoles(organizationId);

      const options: DsSelectOption[] = (data ?? []).map((role) => ({
        label: role.roleName,
        value: role.roleIds.map(String).join(","),
      }));

      setAddRoleOptions(options);
    } catch (error) {
      setAddRoleOptions([]);
      throw new Error(`Failed to fetch roles: ${error}`);
    }
  }, [organizationId]);
   
  const handlePopupClose = useCallback(() => {
    ClosePopup(POPUP_ID);

    // Clear selected User and Role.
    setAddSelectedUsers(undefined);
    setAddSelectedRole(undefined);
    setEditingRowId(null)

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
        locationFlags: {},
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
    setIsDirty(false)
    // Reset User dropdown component.
    setUserSelectKey((previous) => previous + 1);
     onClose();
  }, [onClose]);

  
    // SUBMIT USER ROLE ASSIGNMENTS
  const handleSubmit = useCallback(async () => {
    if (!addSelectedUsers || addSelectedUsers.length===0 || !addSelectedRole) {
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
    
    const userIds= addSelectedUsers.map((user)=>Number(user?.value)).filter(Boolean)

    const payload: AddUserRoleRequest = {
      userIds:userIds,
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
      setIsDirty(false)
      handlePopupClose();

    } catch (error) {
      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: error instanceof Error ? error.message : "Failed to create user assignment",
        type: "error",
        position: "top",
        duration: 3000,
      });
      return;
    } finally {
      setIsSaving(false);
  
    }
  }, [addSelectedUsers, addSelectedRole, assignmentRows, roleApps, onRefresh, handlePopupClose]);

    useEffect(() => {
      if (!isDirty) return;
    
      // Handles browser refresh and tab close.
      const handleBeforeUnload = (event: BeforeUnloadEvent) => {
        event.preventDefault();
        event.returnValue = "";
      };
    
      // Handles browser Back button.
      const handleBackClick = (event: PopStateEvent) => {
        event.preventDefault();
        window.history.back();
      }
      window.addEventListener("beforeunload", handleBeforeUnload);
      window.addEventListener("popstate", handleBackClick);
    
      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
        window.removeEventListener("popstate", handleBackClick);
      };
    }, [isDirty]);

    const handleRequestClose = useCallback(()=>{
        if(isDirty){
          setIsSaved(true)
          return;
        }
        handlePopupClose();
    },[isDirty,setIsSaved])
    
    const handleCancel =useCallback(()=>{
      setIsSaved(false)
    },[])

    const handleConfirmLeave = useCallback(()=>{
      setIsSaved(false);
      handlePopupClose()
    },[handlePopupClose])

   return {
    // state
    searchTimer,
    searchRequestId,
    nextAssignmentId,
    usersCache,

    addUserOptions,
    setAddUserOptions,
    addSelectedUsers,
    setAddSelectedUsers,

    addRoleOptions,
    setAddRoleOptions,
    addSelectedRole,
    setAddSelectedRole,

    addAppOptions,
    setAddAppOptions,
    roleApps,
    setRoleApps,

    addUnitOptions,
    setAddUnitOptions,

    assignmentRows,
    setAssignmentRows,

    isSaving,
    setIsSaving,
    isDirty,
    userSelectKey,
    setUserSelectKey,
    editingRowId,
    setEditingRowId,
    isSaved,


    // handler 

    handleEditRow,
    handleCheckboxSave,
    handleCheckboxClose,
    addAssignmentRow,
    removeAssignmentRow,
    handleAppChange,
    handleUnitsChange,

    handleRequestClose,
    handleCancel,
    handleConfirmLeave,

    // fetcher
    fetchOrganizationUnits,
    fetchRoles,
    handleRoleChange,
    handleUserSearch,
    fetchAllUsers,
    handleSubmit,
    handlePopupClose,
    
  };
}

export default useAddUserRole
