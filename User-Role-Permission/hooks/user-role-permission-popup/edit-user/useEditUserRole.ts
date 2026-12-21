  import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
  import { showToaster } from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
  import { USER_ROLE_PERMISSION_TOASTER_ID } from "@/User-Role-Permission/constants/toaster";
  import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
  import { getAppsByRoleIds } from "@/User-Role-Permission/services/app/appService";
  import { getUserRoles, updateUserRoles } from "@/User-Role-Permission/services/user-role-permission-popup/edit-user/edituserService";
  import { AssignmentFlags, EditableAppRow, UpdateUserRoleAssignmentRequest, UpdateUserRoleRequest } from "@/User-Role-Permission/types/edit-user/editUserRole.types";
  import { OrganizationUnit, RoleAppResponse, UserRoleApiResponse } from "@/User-Role-Permission/types/type";
  import { assignmentKey, copySourceFlagsForNewRole, getEffectiveRoleId, hasRoleAssignmentChanges, isActiveAssignment, toBoolean } from "@/User-Role-Permission/utils/edit-user/editUserRole.helpers";
  import { useCallback, useEffect, useMemo, useState } from "react";


  interface UseEditUserRoleProps {
    userId: number;
    organizationId: number | undefined;
    organizationUnits: OrganizationUnit[];
    onClose: () => void;
    onRefresh: () => void;
  }
  const useEditUserRole = ({
    userId,
    organizationId,
    organizationUnits,
    onClose,
    onRefresh
  }:UseEditUserRoleProps) => {
        const { context } = useUserRolePermissionContext();
        const { roleOptions,selectedRoles, selectedApps } = context;
      
        const [userRoleAssignments, setUserRoleAssignments] = useState<UserRoleApiResponse[]>([]);
      
        const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);
      
        const [appRows, setAppRows] = useState<EditableAppRow[]>([]);

        const [locationsByRoleId, setLocationsByRoleId] = useState<Record<number, DsSelectOption[]>>({});

        const [draftLocationsByRowId, setDraftLocationsByRowId] = useState<
          Record<string, DsSelectOption[]>
        >({});
      
        const [assignmentFlags, setAssignmentFlags] = useState<AssignmentFlags>({});

        const [allLocationOptions, setAllLocationOptions] = useState<DsSelectOption[]>([]);
      
        const [changedRoleIds, setChangedRoleIds] = useState<Set<number>>(new Set());
      
        const [isDirty, setIsDirty] = useState(false);
        const [showUnsavedPopup, setShowUnsavedPopup] = useState(false);
        const [isLoading, setIsLoading] = useState(true);
        const [isSaving, setIsSaving] = useState(false);
        const [errorMessage, setErrorMessage] = useState("");

          const organizationUnitOptions = useMemo<DsSelectOption[]>(
            () =>
              organizationUnits.map((unit) => ({
                value: String(unit.organizationUnitId),
                label: unit.organizationUnitName,
              })),
            [organizationUnits]
          );
        


          const markRolesChanged = useCallback((roleIds: number[]) => {
            setChangedRoleIds((previous) => {
              const next = new Set(previous);
        
              roleIds.forEach((roleId) => {
                if (Number.isFinite(roleId) && roleId > 0) {
                  next.add(roleId);
                }
              });
        
              return next;
            });
        
            setIsDirty(true);
          }, []);
        
          const initializeEditor = useCallback(
            (filteredAssignments: UserRoleApiResponse[], apps: RoleAppResponse[]) => {
              // Actual RoleIds assigned to this user.
              const assignedRoleIds = [
                ...new Set(
                  filteredAssignments
                    .map((assignment) => Number(assignment.roleId))
                    .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
                ),
              ];
        
              const allLocationsByRoleId = new Map<number, Set<string>>();
        
              const allAssignedLocationIds = new Set<string>();
        
              filteredAssignments.forEach((assignment) => {
                const roleId = Number(assignment.roleId);
                const unitId = assignment.organizationUnitId;
        
                if (!Number.isFinite(roleId) || roleId <= 0 || unitId === null || unitId === undefined) {
                  return;
                }
        
                const locationId = String(unitId);
        
                const locations = allLocationsByRoleId.get(roleId) ?? new Set<string>();
        
                locations.add(locationId);
        
                allLocationsByRoleId.set(roleId, locations);
                allAssignedLocationIds.add(locationId);
              });
              const existingOptionIds = new Set(
                organizationUnitOptions.map((option) => String(option.value))
              );
        
              const missingLocationOptions: DsSelectOption[] = [...allAssignedLocationIds]
                .filter((locationId) => !existingOptionIds.has(locationId))
                .map((locationId) => ({
                  value: locationId,
                  label: `Location ${locationId}`,
                }));
        
              const mergedLocationOptions: DsSelectOption[] = [
                ...organizationUnitOptions,
                ...missingLocationOptions,
              ];
        
              setAllLocationOptions(mergedLocationOptions);
        
              const selectedLocations: Record<number, DsSelectOption[]> = {};
        
              assignedRoleIds.forEach((roleId) => {
                const locationIds = allLocationsByRoleId.get(roleId) ?? new Set<string>();
        
                selectedLocations[roleId] = mergedLocationOptions.filter((option) =>
                  locationIds.has(String(option.value))
                );
              });
              const sortedAssignments = [...filteredAssignments].sort((a, b) => {
                const activeDifference = Number(isActiveAssignment(b)) - Number(isActiveAssignment(a));
        
                if (activeDifference !== 0) {
                  return activeDifference;
                }
        
                return Number(b.userRoleId) - Number(a.userRoleId);
              });
        
              const flags: AssignmentFlags = {};
        
              sortedAssignments.forEach((assignment) => {
                const roleId = Number(assignment.roleId);
                const unitId = assignment.organizationUnitId;
        
                if (!Number.isFinite(roleId) || roleId <= 0 || unitId === null || unitId === undefined) {
                  return;
                }
        
                const key = assignmentKey(roleId, String(unitId));
        
                if (!flags[key]) {
                  flags[key] = {
                    isDefault: toBoolean(assignment.isDefault),
                    isProfileVisible: toBoolean(assignment.isProfileVisible),
                  };
                }
              });
        
              const seenApps = new Set<string>();
              const selectedAppIds = new Set(
                selectedApps.flatMap((option) =>
                  String(option.value)
                    .split(",")
                    .map((value) => value.trim())
                    .filter(Boolean)
                )
              );
        
              const rows: EditableAppRow[] = apps
                .filter((app) => assignedRoleIds.includes(Number(app.roleId)))
                .filter((app) => {
                  const key = `${Number(app.roleId)}:${Number(app.appId)}`;
        
                  if (seenApps.has(key)) {
                    return false;
                  }
        
                  seenApps.add(key);
                  return true;
                })
                .map((app) => ({
                  rowId: `app-${Number(app.roleId)}-${Number(app.appId)}`,
                  roleId: Number(app.roleId),
                  roleName: app.roleName,
                  appId: Number(app.appId),
                  appName: app.appName,
                  isDraft: false,
                }))
                .sort((a, b) => {
                  const aIsSelected = selectedAppIds.has(String(a.appId));
                  const bIsSelected = selectedAppIds.has(String(b.appId));
                  const priorityDifference = Number(!aIsSelected) - Number(!bIsSelected);
        
                  if (priorityDifference !== 0) {
                    return priorityDifference;
                  }
        
                  return a.appName.localeCompare(b.appName, undefined, { sensitivity: "base" });
                });
        
              setAssignmentFlags(flags);
              setAppRows(rows);
              setLocationsByRoleId(selectedLocations);
            },
            [organizationUnitOptions, selectedApps]
          );
        
  useEffect(() => {
      let mounted = true;

      const load = async () => {
        try {
          setIsLoading(true);
          setErrorMessage("");

          setIsDirty(false);
          setChangedRoleIds(new Set());

          setUserRoleAssignments([]);
          setRoleApps([]);
          setAppRows([]);
          setLocationsByRoleId({});
          setDraftLocationsByRowId({});
          setAssignmentFlags({});
          setAllLocationOptions(organizationUnitOptions);

          if (organizationId === undefined || organizationId === null) {
            throw new Error("Unable to load apps without a selected organization.");
          }
          const assignments = await getUserRoles(userId);

          console.log("user Roles",assignments)

          const selectedRoleIds = selectedRoles?.flatMap((role)=> 
            String(role.value)
            .split(",")
            .map(id=>Number(id.trim()))
            .filter((id)=>Number.isFinite(id) && id>0)
        );

            const selectedAppIds= selectedApps?.flatMap((app)=>
            String(app.value)
            .split(",")
            .map(id=>Number(id.trim()))
            .filter((id)=>Number.isFinite(id) && id>0)
          );
        
          const filteredAssignment = selectedRoleIds.length===0 ?
             assignments ?? [] : 
             (assignments ?? []).filter((assignment)=> 
            selectedRoleIds.includes(Number(assignment.roleId))
            );

         
     
          if (!mounted) return;

          setUserRoleAssignments(filteredAssignment ?? []);

          const assignedRoleIds = [
            ...new Set(
              filteredAssignment
                .map((assignment) => Number(assignment.roleId))
                .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
            ),
          ];

          if (assignedRoleIds.length === 0) {
            setRoleApps([]);
            setAppRows([]);
            setLocationsByRoleId({});
            setAssignmentFlags({});
            setAllLocationOptions(organizationUnitOptions);
            return;
          }

          const assignedRoleIdSet = new Set(assignedRoleIds);

          const matchingRoleOptions = roleOptions.filter((option) => {
            const optionRoleIds = String(option.value)
              .split(",")
              .map((value) => Number(value.trim()))
              .filter((roleId) => Number.isFinite(roleId) && roleId > 0);

            return optionRoleIds.some((roleId) => assignedRoleIdSet.has(roleId));
          });

          const allRelatedRoleIds = [
            ...new Set(
              matchingRoleOptions.flatMap((option) =>
                String(option.value)
                  .split(",")
                  .map((value) => Number(value.trim()))
                  .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
              )
            ),
          ];

          // const allRelatedRoleIds = assignedRoleIds;

          if (allRelatedRoleIds.length === 0) {
            throw new Error(
              "No matching RoleIds were found for this user's assigned roles. Check the role mapping options."
            );
          };
      const apps = await getAppsByRoleIds(Number(organizationId), allRelatedRoleIds);

          if (!mounted) return;

        const requestedRoleIdSet = new Set(allRelatedRoleIds);

        const allRoleApps = (apps ?? []).filter((app) =>
        requestedRoleIdSet.has(Number(app.roleId))
      );

      const validApps = allRoleApps.filter(
        (app) =>
          selectedAppIds.length === 0 ||
          selectedAppIds.includes(Number(app.appId))
);
          const returnedRoleIds = [...new Set(validApps.map((app) => Number(app.roleId)))];

          const missingRoleIds = allRelatedRoleIds.filter(
            (roleId) => !returnedRoleIds.includes(roleId)
          );

          if (missingRoleIds.length > 0) {
            return;
          }

          setRoleApps(allRoleApps);
          initializeEditor(filteredAssignment, validApps);
        } catch (error) {
          if (!mounted) return;

          setErrorMessage(error instanceof Error ? error.message : "Unable to load user roles.");

          setUserRoleAssignments([]);
          setRoleApps([]);
          setAppRows([]);
          setLocationsByRoleId({});
          setDraftLocationsByRowId({});
          setAssignmentFlags({});
          setAllLocationOptions(organizationUnitOptions);
        } finally {
          if (mounted) {
            setIsLoading(false);
          }
        }
      };

      load();

      return () => {
        mounted = false;
      };
    }, [userId, organizationId, initializeEditor,roleOptions,organizationUnitOptions, selectedRoles,selectedApps]);

    const handleLocationChange = useCallback(
      (rowId: string, roleId: number | null, isDraft: boolean, options: DsSelectOption[]) => {


        // Keep the draft row's displayed selection updated.
        if (isDraft) {
          setDraftLocationsByRowId((previous) => ({
            ...previous,
            [rowId]: options,
          }));
        }

        // All apps belonging to the same actual RoleId
        // share the same location selection.
        if (roleId !== null) {
          setLocationsByRoleId((previous) => ({
            ...previous,
            [roleId]: options,
          }));

          markRolesChanged([roleId]);
        }
      },
      [markRolesChanged]
    );


    const handleCheckboxChange = useCallback(
      (
        roleId: number,
        organizationUnitId: string,
        field: "isDefault" | "isProfileVisible",
        value: boolean
      ) => {
        const key = assignmentKey(roleId, organizationUnitId);

        setAssignmentFlags((previous) => ({
          ...previous,
          [key]: {
            isDefault: previous[key]?.isDefault ?? false,
            isProfileVisible: previous[key]?.isProfileVisible ?? false,
            [field]: value,
          },
        }));

        markRolesChanged([roleId]);
      },
      [markRolesChanged]
    );

  const handleAddRow = useCallback(
      (sourceRowId: string) => {
        const sourceRow = appRows.find((row) => row.rowId === sourceRowId);

        if (!sourceRow) return;
        const sourceLocations =
          sourceRow.roleId === null
            ? (draftLocationsByRowId[sourceRow.rowId] ?? [])
            : (locationsByRoleId[sourceRow.roleId] ?? []);

        const selectedLocationIds = new Set(sourceLocations.map((option) => String(option.value)));

        const copiedLocations = allLocationOptions.filter((option) =>
          selectedLocationIds.has(String(option.value))
        );

        const draftRowId = `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`;

        const draft: EditableAppRow = {
          rowId: draftRowId,
          roleId: null,
          roleName: sourceRow.roleName,
          appId: null,
          appName: "",
          isDraft: true,
          sourceRowId,
        };

        setAppRows((previous) => {
          const sourceIndex = previous.findIndex((row) => row.rowId === sourceRowId);

          const insertIndex = sourceIndex < 0 ? previous.length : sourceIndex + 1;

          return [...previous.slice(0, insertIndex), draft, ...previous.slice(insertIndex)];
        });

        setDraftLocationsByRowId((previous) => ({
          ...previous,
          [draftRowId]: copiedLocations,
        }));

        setIsDirty(true);

      },
      [appRows, draftLocationsByRowId, locationsByRoleId, allLocationOptions]
    );

    const handleDraftAppChange = useCallback(
      (draftRowId: string, option: DsSelectOption | undefined) => {
        if (!option) return;

        const [roleIdValue, appIdValue] = String(option.value).split(":").map(Number);

        const selectedRoleId = roleIdValue;
        const selectedAppId = appIdValue;

        if (
          !Number.isFinite(selectedRoleId) ||
          selectedRoleId <= 0 ||
          !Number.isFinite(selectedAppId) ||
          selectedAppId <= 0
        ) {

          return;
        }

        // Find the exact app using BOTH RoleId and AppId.
        const selectedApp = roleApps.find(
          (app) => Number(app.roleId) === selectedRoleId && Number(app.appId) === selectedAppId
        );

        if (!selectedApp) {
    
          return;
        }

        const draft = appRows.find((row) => row.rowId === draftRowId);

        if (!draft || !draft.isDraft) return;

        const sourceRow = draft.sourceRowId
          ? appRows.find((row) => row.rowId === draft.sourceRowId)
          : undefined;

        if (!sourceRow) {
          return;
        }

        const sourceRoleId = getEffectiveRoleId(sourceRow, appRows);

        // Prevent duplicate app under the same actual RoleId.
        const isAlreadyDisplayed = appRows.some((row) => {
          if (row.rowId === draftRowId || row.roleId === null || row.appId === null) {
            return false;
          }

          return Number(row.roleId) === selectedRoleId && Number(row.appId) === selectedAppId;
        });

        if (isAlreadyDisplayed) {

          return;
        }

        const existingRoleLocations = locationsByRoleId[selectedRoleId];
        const draftLocations = draftLocationsByRowId[draftRowId];

        const sourceLocations =
          sourceRow.roleId === null
            ? (draftLocationsByRowId[sourceRow.rowId] ?? [])
            : (locationsByRoleId[sourceRow.roleId] ?? []);

        let targetLocations = [...sourceLocations];

        if (existingRoleLocations !== undefined) {
          targetLocations = existingRoleLocations;
        }

        if (draftLocations !== undefined) {
          targetLocations = [...draftLocations];
        }


        setLocationsByRoleId((previous) => ({
          ...previous,
          [selectedRoleId]: [...targetLocations],
        }));

        setAssignmentFlags((previous) =>
          copySourceFlagsForNewRole(
            previous,
            sourceRoleId,
            selectedRoleId,
            existingRoleLocations,
            targetLocations
          )
        );


        setAppRows((previous) =>
          previous.map((row) =>
            row.rowId === draftRowId
              ? {
                  ...row,
                  roleId: selectedRoleId,
                  roleName: sourceRow.roleName,
                  appId: selectedAppId,
                  appName: selectedApp.appName,
                  isDraft: true,
                }
              : row
          )
        );

        // Show the selected RoleId's locations in this draft row.
        setDraftLocationsByRowId((previous) => ({
          ...previous,
          [draftRowId]: [...targetLocations],
        }));

        // PATCH processes this actual RoleId independently.
        markRolesChanged([selectedRoleId]);


      },
      [appRows, roleApps, locationsByRoleId, draftLocationsByRowId, markRolesChanged]
    );

    const handleRemoveDraft = useCallback(
      (rowId: string) => {
        const row = appRows.find((item) => item.rowId === rowId);

        if (!row || !row.isDraft) return;

        const remainingRows = appRows.filter((item) => item.rowId !== rowId);

        setAppRows((previous) => previous.filter((item) => item.rowId !== rowId));

        setDraftLocationsByRowId((previous) => {
          const next = { ...previous };
          delete next[rowId];
          return next;
        });

        if (row.roleId !== null) {
          const hasRemainingDraftForRole = remainingRows.some(
            (item) => item.isDraft && item.roleId === row.roleId
          );
          const roleHasSavedAssignments = userRoleAssignments.some(
            (assignment) => Number(assignment.roleId) === row.roleId
          );
          const hasSavedAssignmentChanges =
            roleHasSavedAssignments &&
            hasRoleAssignmentChanges(
              row.roleId,
              locationsByRoleId,
              assignmentFlags,
              userRoleAssignments
            );

          if (!hasRemainingDraftForRole && !hasSavedAssignmentChanges) {
            const nextChangedRoleIds = new Set(changedRoleIds);
            nextChangedRoleIds.delete(row.roleId);
            setChangedRoleIds(nextChangedRoleIds);
            setIsDirty(nextChangedRoleIds.size > 0);

            if (!roleHasSavedAssignments) {
              setLocationsByRoleId((previous) => {
                const next = { ...previous };
                delete next[row.roleId as number];
                return next;
              });
              setAssignmentFlags((previous) => {
                const next = { ...previous };
                const roleKeyPrefix = `${row.roleId}:`;

                Object.keys(next).forEach((key) => {
                  if (key.startsWith(roleKeyPrefix)) {
                    delete next[key];
                  }
                });

                return next;
              });
            }
          } else {
            setIsDirty(true);
          }
        } else {
          setIsDirty(changedRoleIds.size > 0);
        }

      },
      [appRows, assignmentFlags, changedRoleIds, locationsByRoleId, userRoleAssignments]
    );

    const buildPayload = useCallback((): UpdateUserRoleRequest => {
      const roleIdsToSync = Array.from(changedRoleIds).filter(
        (roleId) => Number.isFinite(roleId) && roleId > 0
      );

      const payloadAssignments: UpdateUserRoleAssignmentRequest[] = [];

      roleIdsToSync.forEach((roleId) => {
        // One shared location list per actual RoleId.
        const locations = locationsByRoleId[roleId] ?? [];

        locations.forEach((location) => {
          const organizationUnitId = Number(location.value);

          if (!Number.isFinite(organizationUnitId) || organizationUnitId <= 0) {
            return;
          }

          // Find the existing record for this RoleId + location.
          // Prefer ACTV, then latest UserRoleId.
          const existing = userRoleAssignments
            .filter(
              (assignment) =>
                Number(assignment.roleId) === roleId &&
                Number(assignment.organizationUnitId) === organizationUnitId
            )
            .sort((a, b) => {
              const activeDifference = Number(isActiveAssignment(b)) - Number(isActiveAssignment(a));

              return activeDifference || Number(b.userRoleId) - Number(a.userRoleId);
            })[0];

          const flags = assignmentFlags[assignmentKey(roleId, String(organizationUnitId))];

          // Ensure one assignment per RoleId + location.
          const alreadyAdded = payloadAssignments.some(
            (assignment) =>
              assignment.roleId === roleId && assignment.organizationUnitId === organizationUnitId
          );

          if (alreadyAdded) return;

          payloadAssignments.push({
            userRoleId: existing?.userRoleId ?? null,
            roleId,
            organizationUnitId,
            isDefault: flags?.isDefault ?? false,
            isProfileVisible: flags?.isProfileVisible ?? false,
          });
        });
      });

      const payload: UpdateUserRoleRequest = {
        userId,
        roleIdsToSync,
        assignments: payloadAssignments,
      };

      return payload;
    }, [changedRoleIds, locationsByRoleId, userRoleAssignments, assignmentFlags, userId]);

    const handlePopupClose = useCallback(() => {
      setUserRoleAssignments([]);
      setRoleApps([]);
      setAppRows([]);
      setLocationsByRoleId({});
      setDraftLocationsByRowId({});
      setAssignmentFlags({});
      setAllLocationOptions([]);
      setChangedRoleIds(new Set());

      setIsDirty(false);
      setIsLoading(true);
      setIsSaving(false);
      setErrorMessage("");

      onClose();
    }, [onClose]);  

    const handleDeleteSourceRow = useCallback(
      async (rowId: string) => {
        const row = appRows.find((item) => item.rowId === rowId);

        if (!row || row.isDraft || row.roleId === null) {
          return;
        }

        if (isDirty) {
          const message = "Submit or discard your pending changes before deleting a saved row.";
          setErrorMessage(message);
          showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
            message,
            type: "error",
            position: "top",
            duration: 3000,
          });
          return;
        }

        try {
          setIsSaving(true);
          setErrorMessage("");

          // PATCH sync deactivates saved assignments omitted for the role being synced.
          const payload: UpdateUserRoleRequest = {
            userId,
            roleIdsToSync: [row.roleId],
            assignments: [],
          };
          const response = await updateUserRoles(userId, payload);

          if (!response.success) {
            throw new Error(response.message || "Unable to deactivate this row's assignments.");
          }

          showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
            message: "User assignments deactivated successfully.",
            type: "success",
            position: "top",
          });

          await onRefresh();
          handlePopupClose();
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unable to deactivate this row's assignments.";
          setErrorMessage(message);
          showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
            message,
            type: "error",
            position: "top",
            duration: 3000,
          });
        } finally {
          setIsSaving(false);
        }
      },
      [
        appRows,
        handlePopupClose,
        isDirty,
        onRefresh,
        userId,
      ]
    );

    const handleRequestClose =useCallback(()=>{
      if(isDirty){
        setShowUnsavedPopup(true);
        return;
      }
      handlePopupClose();
    }, [isDirty, setShowUnsavedPopup]);

    const handleConfirmLeave = useCallback(() => { 
        setShowUnsavedPopup(false);
        handlePopupClose();
      },[handlePopupClose])
     const handleCancel = useCallback(() => {
    setShowUnsavedPopup(false);
  }, []);

    const handleSubmit = async () => {
      if (!isDirty || changedRoleIds.size === 0) {
        return;
      }

      try {
        setIsSaving(true);
        setErrorMessage("");

        const payload = buildPayload();

        const response = await updateUserRoles(userId, payload);

        if (!response.success) {
          throw new Error(response.message || "Unable to update assignments.");
        }

        showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
          message: "User assignments updated successfully.",
          type: "success",
          position: "top",
        });

        await onRefresh();
        setIsDirty(false);
        handlePopupClose();
      } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save user assignments.";
        setErrorMessage(message);
        showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
          message,
          type: "error",
          position: "top",
          duration: 3000,
        });
      } finally {
        setIsSaving(false);
      }


  
      
    };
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

  return {
    roleOptions,
    userRoleAssignments,
    roleApps,
    appRows,
    locationsByRoleId,
    draftLocationsByRowId,
    assignmentFlags,
    allLocationOptions,
    changedRoleIds,
    isDirty,
    isLoading,
    isSaving,
    errorMessage,
    showUnsavedPopup,
    setShowUnsavedPopup,

    handlePopupClose,
    handleRemoveDraft,
    handleDeleteSourceRow,
    handleAddRow,
    handleDraftAppChange,
    handleCheckboxChange,
    handleLocationChange,
    handleSubmit,
    handleRequestClose,
    handleConfirmLeave,
    handleCancel,
  };
  }

  export default useEditUserRole
