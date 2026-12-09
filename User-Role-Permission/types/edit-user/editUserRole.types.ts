import { TableRowData } from "@/lib/Elements/DsComponents/DsTableNew/types";

export interface EditableAppRow extends TableRowData {
  rowId: string;
  roleId: number | null;
  roleName: string;
  appId: number | null;
  appName: string;
  isDraft: boolean;
  sourceRowId?: string;
}

export interface AssignmentFlags {
  [key: string]: {
    isDefault: boolean;
    isProfileVisible: boolean;
  };
  
}

export interface LocationRow extends TableRowData {
  rowId: string;
  organizationUnitId: string;
  organizationUnitName: string;
}


// One assignment sent to PATCH API
export interface UpdateUserRoleAssignmentRequest {
  userRoleId: number | null;
  roleId: number;
  organizationUnitId: number;
  isDefault: boolean;
  isProfileVisible: boolean;
}

// PATCH request body
export interface UpdateUserRoleRequest {
  userId: number;
  roleIdsToSync: number[];
  assignments: UpdateUserRoleAssignmentRequest[];
}

// PATCH API response
export interface UpdateUserRoleResponse {
  success: boolean;
  message: string;
  userId: number;
  updatedAssignments?: number;
}