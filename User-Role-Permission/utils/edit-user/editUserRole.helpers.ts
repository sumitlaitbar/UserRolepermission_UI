import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import { AssignmentFlags, EditableAppRow, LocationRow } from "@/User-Role-Permission/types/edit-user/editUserRole.types";
import { RoleAppResponse, UserRoleApiResponse } from "@/User-Role-Permission/types/type";


// Checkbox identity is RoleId + OrganizationUnitId.
export const flagKey = (roleId: number, organizationUnitId: string): string =>
  `${roleId}:${organizationUnitId}`;


export const hasAssignmentFlagChanges = (
  locations: LocationRow[],
  roleId: number,
  assignmentFlags: AssignmentFlags,
  draftAssignmentFlags: AssignmentFlags
): boolean =>
  locations.some((location) => {
    const key = flagKey(roleId, location.organizationUnitId);
    const original = assignmentFlags[key] ?? {
      isDefault: false,
      isProfileVisible: false,
    };
    const draft = draftAssignmentFlags[key] ?? original;

    return (
      draft.isDefault !== original.isDefault || draft.isProfileVisible !== original.isProfileVisible
    );
  });



export const createDraftFlagChangeHandler =
  (
    roleId: number,
    setDraftAssignmentFlags: React.Dispatch<React.SetStateAction<AssignmentFlags>>
  ) =>
  (organizationUnitId: string, field: "isDefault" | "isProfileVisible", value: boolean): void => {
    const key = flagKey(roleId, organizationUnitId);

    setDraftAssignmentFlags((previous) => ({
      ...previous,
      [key]: {
        isDefault: previous[key]?.isDefault ?? false,
        isProfileVisible: previous[key]?.isProfileVisible ?? false,
        [field]: value,
      },
    }));
  };


  export const normalizeRoleName = (value: string | undefined): string => (value ?? "").trim().toLowerCase();
  
  export const appOptionValue = (app: RoleAppResponse): string =>
    `${Number(app.roleId)}:${Number(app.appId)}`;
  
  export const getEffectiveRoleId = (
    row: EditableAppRow,
    appRows: EditableAppRow[]
  ): number | null => {
    let currentRow = row;
  
    while (currentRow.roleId === null && currentRow.sourceRowId) {
      const sourceRow = appRows.find((item) => item.rowId === currentRow.sourceRowId);
  
      if (!sourceRow) {
        return null;
      }
  
      currentRow = sourceRow;
    }
  
    return currentRow.roleId;
  };
  



  export const assignmentKey = (roleId: number, organizationUnitId: string): string =>
    `${roleId}:${organizationUnitId}`;
  
  export const isActiveAssignment = (assignment: UserRoleApiResponse): boolean =>
    String(assignment.status ?? "")
      .trim()
      .toUpperCase() === "ACTV";
  
 export  const toBoolean = (value: number | null | undefined): boolean => Number(value) === 1;
  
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
  
  export const copySourceFlagsForNewRole = (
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
  
  export const hasRoleAssignmentChanges = (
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