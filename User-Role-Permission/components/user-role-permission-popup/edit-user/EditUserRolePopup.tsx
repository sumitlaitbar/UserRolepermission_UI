"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

import style from "./EditUserRolePopup.module.css";

import {
  OrganizationUnit,
  RoleAppResponse,
  UpdateUserRoleAssignmentRequest,
  UpdateUserRoleRequest,
  UserRoleApiResponse,
} from "@/User-Role-Permission/types/type";

import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";

import DsPopup, { ClosePopup, OpenPopup } from "@/lib/Elements/DsComponents/DsPopup/DsPopup";

import DsButton from "@/lib/Elements/DsComponents/DsButtons/DsButton";
import DsName from "@/lib/Elements/DsComponents/DsName/DsName";
import Loader from "@/lib/Elements/DsComponents/DsLoader/loader";

import useOrganizationId from "@/User-Role-Permission/hooks/useOrganizationId";

import {
  getUserRoles,
  updateUserRoles,
} from "@/User-Role-Permission/services/user-role-permission-popup/edit-user/edituserService";

import { getAppsByRoleIds } from "@/User-Role-Permission/services/app/appService";

import EditUserRoleTable, {
  AssignmentFlags,
  EditableAppRow,
  getEffectiveRoleId,
} from "./EditUserRoleTable";

import { useUserRolePermissionContext } from "@/User-Role-Permission/context/UserRolePermissionContext";
import { showToaster } from "@/lib/Elements/DsComponents/DsToaster/NewToaster";
import { USER_ROLE_PERMISSION_TOASTER_ID } from "@/User-Role-Permission/constants/toaster";

interface EditUserRolePopupProps {
  userId: number;
  userName: string;
  organizationUnits: OrganizationUnit[];
  isLoadingOrganizationUnits: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

const assignmentKey = (roleId: number, organizationUnitId: string): string =>
  `${roleId}:${organizationUnitId}`;

const isActiveAssignment = (assignment: UserRoleApiResponse): boolean =>
  String(assignment.status ?? "")
    .trim()
    .toUpperCase() === "ACTV";

const toBoolean = (value: number | null | undefined): boolean => Number(value) === 1;

const copyAssignmentFlagsForRole = (
  assignmentFlags: AssignmentFlags,
  sourceRoleId: number,
  targetRoleId: number,
  locations: DsSelectOption[]
): AssignmentFlags => {
  const next = { ...assignmentFlags };

  locations.forEach((location) => {
    const locationId = String(location.value);
    const sourceFlags = assignmentFlags[assignmentKey(sourceRoleId, locationId)] ?? {
      isDefault: false,
      isProfileVisible: false,
    };

    next[assignmentKey(targetRoleId, locationId)] = { ...sourceFlags };
  });

  return next;
};

const copySourceFlagsForNewRole = (
  assignmentFlags: AssignmentFlags,
  sourceRoleId: number | null,
  targetRoleId: number,
  existingRoleLocations: DsSelectOption[] | undefined,
  targetLocations: DsSelectOption[]
): AssignmentFlags => {
  if (existingRoleLocations !== undefined || sourceRoleId === null) {
    return assignmentFlags;
  }

  return copyAssignmentFlagsForRole(assignmentFlags, sourceRoleId, targetRoleId, targetLocations);
};

const hasRoleAssignmentChanges = (
  roleId: number,
  locationsByRoleId: Record<number, DsSelectOption[]>,
  assignmentFlags: AssignmentFlags,
  userRoleAssignments: UserRoleApiResponse[]
): boolean => {
  const originalAssignments = userRoleAssignments.filter(
    (assignment) => Number(assignment.roleId) === roleId
  );
  const originalLocationIds = new Set(
    originalAssignments
      .filter(
        (assignment) =>
          assignment.organizationUnitId !== null && assignment.organizationUnitId !== undefined
      )
      .map((assignment) => String(assignment.organizationUnitId))
  );
  const currentLocationIds = new Set(
    (locationsByRoleId[roleId] ?? []).map((location) => String(location.value))
  );

  if (
    originalLocationIds.size !== currentLocationIds.size ||
    [...originalLocationIds].some((locationId) => !currentLocationIds.has(locationId))
  ) {
    return true;
  }

  const initialFlags = new Map<string, { isDefault: boolean; isProfileVisible: boolean }>();
  const sortedAssignments = [...originalAssignments].sort((a, b) => {
    const activeDifference = Number(isActiveAssignment(b)) - Number(isActiveAssignment(a));

    return activeDifference || Number(b.userRoleId) - Number(a.userRoleId);
  });

  sortedAssignments.forEach((assignment) => {
    if (assignment.organizationUnitId === null || assignment.organizationUnitId === undefined) {
      return;
    }

    const locationId = String(assignment.organizationUnitId);

    if (!initialFlags.has(locationId)) {
      initialFlags.set(locationId, {
        isDefault: toBoolean(assignment.isDefault),
        isProfileVisible: toBoolean(assignment.isProfileVisible),
      });
    }
  });

  const roleKeyPrefix = `${roleId}:`;
  const flagLocationIds = Object.keys(assignmentFlags)
    .filter((key) => key.startsWith(roleKeyPrefix))
    .map((key) => key.slice(roleKeyPrefix.length));
  const locationIds = new Set([...initialFlags.keys(), ...flagLocationIds]);

  return [...locationIds].some((locationId) => {
    const key = assignmentKey(roleId, locationId);
    const original = initialFlags.get(locationId) ?? {
      isDefault: false,
      isProfileVisible: false,
    };
    const current = assignmentFlags[key] ?? {
      isDefault: false,
      isProfileVisible: false,
    };

    return (
      original.isDefault !== current.isDefault ||
      original.isProfileVisible !== current.isProfileVisible
    );
  });
};

const EditUserRolePopup = ({
  userId,
  userName,
  organizationUnits,
  isLoadingOrganizationUnits,
  onClose,
  onRefresh,
}: EditUserRolePopupProps): React.ReactElement => {
  const selectedOrganizationId = useOrganizationId();

  const { context } = useUserRolePermissionContext();

  const { roleOptions, selectedApps } = context;

  const [userRoleAssignments, setUserRoleAssignments] = useState<UserRoleApiResponse[]>([]);

  const [roleApps, setRoleApps] = useState<RoleAppResponse[]>([]);

  const [appRows, setAppRows] = useState<EditableAppRow[]>([]);

  // Location selections are stored independently per actual RoleId.
  const [locationsByRoleId, setLocationsByRoleId] = useState<Record<number, DsSelectOption[]>>({});

  // Temporary location selections for draft rows.
  const [draftLocationsByRowId, setDraftLocationsByRowId] = useState<
    Record<string, DsSelectOption[]>
  >({});

  // Checkbox flags are keyed by RoleId + OrganizationUnitId.
  const [assignmentFlags, setAssignmentFlags] = useState<AssignmentFlags>({});

  // Includes normal organization locations and previously assigned
  // locations that are missing from the organization-unit API.
  const [allLocationOptions, setAllLocationOptions] = useState<DsSelectOption[]>([]);

  // Tracks actual RoleIds that need to be synchronized by PATCH.
  const [changedRoleIds, setChangedRoleIds] = useState<Set<number>>(new Set());

  const [isDirty, setIsDirty] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // --------------------------------------------------
  // ORGANIZATION UNIT OPTIONS
  // --------------------------------------------------

  const organizationUnitOptions = useMemo<DsSelectOption[]>(
    () =>
      organizationUnits.map((unit) => ({
        value: String(unit.organizationUnitId),
        label: unit.organizationUnitName,
      })),
    [organizationUnits]
  );

  // --------------------------------------------------
  // MARK ACTUAL ROLE IDS AS CHANGED
  // --------------------------------------------------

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

  // --------------------------------------------------
  // INITIALIZE LOCATIONS, FLAGS AND APP ROWS
  // --------------------------------------------------

  const initializeEditor = useCallback(
    (assignments: UserRoleApiResponse[], apps: RoleAppResponse[]) => {
      // Actual RoleIds assigned to this user.
      const assignedRoleIds = [
        ...new Set(
          assignments
            .map((assignment) => Number(assignment.roleId))
            .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
        ),
      ];

      // Collect all assigned locations, including ACTV and INACT.
      // Locations are collected independently for each RoleId.
      const allLocationsByRoleId = new Map<number, Set<string>>();

      const allAssignedLocationIds = new Set<string>();

      assignments.forEach((assignment) => {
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

      // Find locations already available from the organization API.
      const existingOptionIds = new Set(
        organizationUnitOptions.map((option) => String(option.value))
      );

      // Add previously assigned locations missing from the API.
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

      // Initialize selected locations for each actual RoleId.
      // Both ACTV and INACT records are included here.
      const selectedLocations: Record<number, DsSelectOption[]> = {};

      assignedRoleIds.forEach((roleId) => {
        const locationIds = allLocationsByRoleId.get(roleId) ?? new Set<string>();

        selectedLocations[roleId] = mergedLocationOptions.filter((option) =>
          locationIds.has(String(option.value))
        );
      });

      // Prefer ACTV records, then the latest UserRoleId.
      const sortedAssignments = [...assignments].sort((a, b) => {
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

        // First record wins because records are already sorted.
        if (!flags[key]) {
          flags[key] = {
            isDefault: toBoolean(assignment.isDefault),
            isProfileVisible: toBoolean(assignment.isProfileVisible),
          };
        }
      });

      // Initially display only apps belonging to RoleIds
      // already assigned to this user.
      //
      // App identity is RoleId + AppId.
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

      console.log("========== INITIALIZE EDITOR ==========");
      console.log("Assigned RoleIds:", assignedRoleIds);
      console.log("UserRole assignments:", assignments);
      console.log("Apps returned:", apps);
      console.log("Final app rows:", rows);
      console.log("All locations by RoleId:", selectedLocations);
      console.log("Merged location options:", mergedLocationOptions);
      console.log("Assignment flags:", flags);
      console.log("=======================================");

      setAssignmentFlags(flags);
      setAppRows(rows);
      setLocationsByRoleId(selectedLocations);
    },
    [organizationUnitOptions, selectedApps]
  );

  // --------------------------------------------------
  // OPEN POPUP
  // --------------------------------------------------

  useEffect(() => {
    OpenPopup("EditUserPopup");

    return () => {
      ClosePopup("EditUserPopup");
    };
  }, []);

  // --------------------------------------------------
  // LOAD USER ROLE RECORDS AND RELATED ROLE APPS
  // --------------------------------------------------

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

        console.log("========== EDIT USER DATA LOAD ==========");
        console.log("Selected UserId:", userId);
        console.log("Selected OrganizationId:", selectedOrganizationId);
        console.log("Role options:", roleOptions);

        if (selectedOrganizationId === undefined || selectedOrganizationId === null) {
          throw new Error("Unable to load apps without a selected organization.");
        }

        // STEP 1:
        // Get all UserRole records for this user.
        // The response should include ACTV and INACT records.
        const assignments = await getUserRoles(userId);

        if (!mounted) return;

        console.log("UserRole API response:", assignments);

        setUserRoleAssignments(assignments);

        // STEP 2:
        // Extract actual RoleIds from UserRole records.
        const assignedRoleIds = [
          ...new Set(
            assignments
              .map((assignment) => Number(assignment.roleId))
              .filter((roleId) => Number.isFinite(roleId) && roleId > 0)
          ),
        ];

        console.log("Actual assigned RoleIds:", assignedRoleIds);

        // No assigned roles means there are no existing app rows.
        if (assignedRoleIds.length === 0) {
          setRoleApps([]);
          setAppRows([]);
          setLocationsByRoleId({});
          setAssignmentFlags({});
          setAllLocationOptions(organizationUnitOptions);
          return;
        }

        // STEP 3:
        // Wait for roleOptions to be loaded by the context.
        // The effect runs again when roleOptions changes.
        if (!roleOptions || roleOptions.length === 0) {
          console.log("Waiting for roleOptions to load...");
          return;
        }

        const assignedRoleIdSet = new Set(assignedRoleIds);

        // STEP 4:
        // Find role-name options containing at least one
        // RoleId assigned to this user.
        const matchingRoleOptions = roleOptions.filter((option) => {
          const optionRoleIds = String(option.value)
            .split(",")
            .map((value) => Number(value.trim()))
            .filter((roleId) => Number.isFinite(roleId) && roleId > 0);

          return optionRoleIds.some((roleId) => assignedRoleIdSet.has(roleId));
        });

        console.log("Matching role-name options:", matchingRoleOptions);

        // STEP 5:
        // Get every RoleId belonging to those role names.
        // This is required for the Add dropdown.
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

        console.log("All related RoleIds for app dropdown:", allRelatedRoleIds);

        if (allRelatedRoleIds.length === 0) {
          throw new Error(
            "No matching RoleIds were found for this user's assigned roles. Check the role mapping options."
          );
        }

        // STEP 6:
        // Fetch apps for ALL related RoleIds.
        const apps = await getAppsByRoleIds(Number(selectedOrganizationId), allRelatedRoleIds);

        if (!mounted) return;

        console.log("========== APP API DEBUG ==========");
        console.log("User assigned RoleIds:", assignedRoleIds);
        console.log("All requested RoleIds:", allRelatedRoleIds);
        console.log("Total apps returned by API:", apps.length);

        console.table(
          apps.map((app) => ({
            roleId: app.roleId,
            roleName: app.roleName,
            appId: app.appId,
            appName: app.appName,
          }))
        );

        console.log("===================================");

        // STEP 7:
        // Keep only apps belonging to requested RoleIds.
        const requestedRoleIdSet = new Set(allRelatedRoleIds);

        const validApps = apps.filter((app) => requestedRoleIdSet.has(Number(app.roleId)));

        const returnedRoleIds = [...new Set(validApps.map((app) => Number(app.roleId)))];

        const missingRoleIds = allRelatedRoleIds.filter(
          (roleId) => !returnedRoleIds.includes(roleId)
        );

        if (missingRoleIds.length > 0) {
          console.warn("Related RoleIds with no apps returned:", missingRoleIds);
        }

        console.log("All related apps returned:", validApps);

        // STEP 8:
        // Store all related apps.
        //
        // initializeEditor displays only the apps belonging
        // to the user's already-assigned RoleIds.
        setRoleApps(validApps);
        initializeEditor(assignments, validApps);
        console.log("========== NEW USER EDIT ==========");
        console.log("Current userId:", userId);
        console.log("Assignments:", assignments);
        console.log("Loaded roleApps:", validApps);
        console.log("Role options:", roleOptions);
        console.log("==================================");

        console.log("========== EDIT USER DATA LOADED ==========");
      } catch (error) {
        if (!mounted) return;

        console.error("EDIT USER LOAD ERROR:", error);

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
  }, [userId, selectedOrganizationId, initializeEditor, organizationUnitOptions, roleOptions]);

  // --------------------------------------------------
  // CLOSE POPUP AND CLEAR STATE
  // --------------------------------------------------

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

  // --------------------------------------------------
  // LOCATION CHANGE
  // --------------------------------------------------

  const handleLocationChange = useCallback(
    (rowId: string, roleId: number | null, isDraft: boolean, options: DsSelectOption[]) => {
      console.log("LOCATION CHANGE:", {
        rowId,
        roleId,
        isDraft,
        selectedLocations: options,
      });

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

  // --------------------------------------------------
  // CHECKBOX CHANGE
  // --------------------------------------------------

  const handleCheckboxChange = useCallback(
    (
      roleId: number,
      organizationUnitId: string,
      field: "isDefault" | "isProfileVisible",
      value: boolean
    ) => {
      const key = assignmentKey(roleId, organizationUnitId);

      console.log("ASSIGNMENT FLAG CHANGE:", {
        roleId,
        organizationUnitId,
        field,
        value,
      });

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

  // --------------------------------------------------
  // ADD APP ROW
  // --------------------------------------------------

  const handleAddRow = useCallback(
    (sourceRowId: string) => {
      const sourceRow = appRows.find((row) => row.rowId === sourceRowId);

      if (!sourceRow) return;
      console.log("ADD CLICKED FOR USER");
      console.log("Current appRows:", appRows);
      console.log("Current roleApps:", roleApps);
      const sourceLocations =
        sourceRow.roleId === null
          ? (draftLocationsByRowId[sourceRow.rowId] ?? [])
          : (locationsByRoleId[sourceRow.roleId] ?? []);

      const selectedLocationIds = new Set(sourceLocations.map((option) => String(option.value)));

      const copiedLocations = allLocationOptions.filter((option) =>
        selectedLocationIds.has(String(option.value))
      );

      console.log("ADD CLICKED FOR USER");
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

      console.log("ADD ICON CLICKED");
      console.log("Clicked source row:", sourceRow);
      console.log("Source RoleName:", sourceRow.roleName);
      console.log("All fetched role apps:", roleApps);
    },
    [userId, appRows, roleApps, draftLocationsByRowId, locationsByRoleId, allLocationOptions]
  );

  // --------------------------------------------------
  // SELECT APP IN DRAFT ROW
  // --------------------------------------------------

  const handleDraftAppChange = useCallback(
    (draftRowId: string, option: DsSelectOption | undefined) => {
      if (!option) return;

      // Dropdown value format: RoleId:AppId
      const [roleIdValue, appIdValue] = String(option.value).split(":").map(Number);

      const selectedRoleId = roleIdValue;
      const selectedAppId = appIdValue;

      if (
        !Number.isFinite(selectedRoleId) ||
        selectedRoleId <= 0 ||
        !Number.isFinite(selectedAppId) ||
        selectedAppId <= 0
      ) {
        console.warn("Invalid selected RoleId or AppId:", option);
        return;
      }

      // Find the exact app using BOTH RoleId and AppId.
      const selectedApp = roleApps.find(
        (app) => Number(app.roleId) === selectedRoleId && Number(app.appId) === selectedAppId
      );

      if (!selectedApp) {
        console.warn("Selected app not found:", option);
        return;
      }

      const draft = appRows.find((row) => row.rowId === draftRowId);

      if (!draft || !draft.isDraft) return;

      const sourceRow = draft.sourceRowId
        ? appRows.find((row) => row.rowId === draft.sourceRowId)
        : undefined;

      if (!sourceRow) {
        console.warn("Source row not found.");
        return;
      }

      const sourceRoleId = getEffectiveRoleId(sourceRow, appRows);

      // Do not block a RoleId just because the user
      // does not currently have an assignment for it.
      // Selecting an app under a related RoleId is allowed.

      // Prevent duplicate app under the same actual RoleId.
      const isAlreadyDisplayed = appRows.some((row) => {
        if (row.rowId === draftRowId || row.roleId === null || row.appId === null) {
          return false;
        }

        return Number(row.roleId) === selectedRoleId && Number(row.appId) === selectedAppId;
      });

      if (isAlreadyDisplayed) {
        console.warn("This app is already displayed:", selectedApp);
        return;
      }

      // If this RoleId already has locations, reuse them.
      // Otherwise copy the source row's selected locations.
      const existingRoleLocations = locationsByRoleId[selectedRoleId];

      const sourceLocations =
        sourceRow.roleId === null
          ? (draftLocationsByRowId[sourceRow.rowId] ?? [])
          : (locationsByRoleId[sourceRow.roleId] ?? []);

      const targetLocations =
        existingRoleLocations !== undefined ? existingRoleLocations : [...sourceLocations];

      // Initialize the selected RoleId's independent location state.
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

      // Update the draft with the selected app.
      // Keep the source roleName so it stays in the same
      // displayed role-name section.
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

      console.log("========== DRAFT APP SELECTED ==========");
      console.log("Selected app:", selectedApp);
      console.log("Selected RoleId:", selectedRoleId);
      console.log("Selected AppId:", selectedAppId);
      console.log("Source RoleName:", sourceRow.roleName);
      console.log("Locations:", targetLocations);
      console.log("========================================");
    },
    [appRows, roleApps, locationsByRoleId, draftLocationsByRowId, markRolesChanged]
  );

  // --------------------------------------------------
  // REMOVE DRAFT ROW
  // --------------------------------------------------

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

      // Removing a draft app row does not delete UserRole records.
      console.log("REMOVED DRAFT ROW:", row);
    },
    [appRows, assignmentFlags, changedRoleIds, locationsByRoleId, userRoleAssignments]
  );

  // --------------------------------------------------
  // BUILD PATCH PAYLOAD
  // --------------------------------------------------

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

    console.log("========== PATCH PAYLOAD ==========");
    console.log(JSON.stringify(payload, null, 2));
    console.log("===================================");

    return payload;
  }, [changedRoleIds, locationsByRoleId, userRoleAssignments, assignmentFlags, userId]);

  // --------------------------------------------------
  // SUBMIT PATCH
  // --------------------------------------------------

  const handleSubmit = async () => {
    if (!isDirty || changedRoleIds.size === 0) {
      console.warn("No changes to submit.");
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage("");

      const payload = buildPayload();

      console.log("PATCH REQUEST:", payload);

      const response = await updateUserRoles(userId, payload);

      console.log("PATCH RESPONSE:", response);

      if (!response.success) {
        throw new Error(response.message || "Unable to update assignments.");
      }

      console.log("User roles updated successfully.");
      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message: "User assignments updated successfully.",
        type: "success",
        position: "top",
      });

      await onRefresh();
      handlePopupClose();
    } catch (error) {
      console.error("FAILED TO UPDATE USER ASSIGNMENTS:", error);

      const message = error instanceof Error ? error.message : "Unable to save user assignments.";
      setErrorMessage(message);
      showToaster(USER_ROLE_PERMISSION_TOASTER_ID, {
        message,
        type: "error",
        position: "top",
        duration: 5000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  // If the user has assignments but roleOptions have not loaded,
  // keep the loader visible. The loading effect runs again when
  // roleOptions changes.
  const isWaitingForRoleOptions = userRoleAssignments.length > 0 && roleOptions.length === 0;

  const isPopupLoading = isLoading || isLoadingOrganizationUnits || isWaitingForRoleOptions;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <DsPopup
      id="EditUserPopup"
      title={<DsName id={`edit-user-name-${userId}`} name={userName} />}
      size="large"
      type="standard"
      position="center"
      onClose={handlePopupClose}
    >
      <div className={style.editContainer}>
        {/* <div className={style.userDetails}>
          <div className={style.userNameText}>
            <DsName id={`edit-user-name-${userId}`} name={userName} />
          </div>

          <p
            style={{
              font: "small-caption",
              color: "grey",
            }}
          >
            User ID: {userId}
          </p> */}
        {/* </div> */}

        <div className={style.editContent}>
          {isPopupLoading ? (
            <Loader type="trail" isPageLoader className={style.loader} />
          ) : (
            <EditUserRoleTable
              userId={userId}
              appRows={appRows}
              roleApps={roleApps}
              roleOptions={roleOptions}
              organizationUnits={organizationUnits}
              locationsByRoleId={locationsByRoleId}
              draftLocationsByRowId={draftLocationsByRowId}
              assignmentFlags={assignmentFlags}
              organizationUnitOptions={allLocationOptions}
              onLocationChange={handleLocationChange}
              onCheckboxChange={handleCheckboxChange}
              onAddRow={handleAddRow}
              onDraftAppChange={handleDraftAppChange}
              onRemoveDraft={handleRemoveDraft}
            />
          )}
        </div>

        {!isPopupLoading && (
          <div className={style.submitWrapper}>
            <DsButton
              id="SubmitOrganizationUnits"
              label={isSaving ? "Saving..." : "Submit"}
              buttonSize="btnMedium"
              buttonColor="btnPrimary"
              buttonViewStyle="btnContained"
              disable={isSaving || !isDirty || changedRoleIds.size === 0}
              onClick={handleSubmit}
            />
          </div>
        )}
      </div>
    </DsPopup>
  );
};

export default React.memo(EditUserRolePopup);
