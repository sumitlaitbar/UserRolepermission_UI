import { DsSelectOption } from "@/lib/Elements/DsComponents/DsSelect/DsSingleSelect";
import { TableRowData } from "@/lib/Elements/DsComponents/DsTableNew/types";

export interface LocationFlags {
  isDefault: boolean;
  isProfileVisible: boolean;
}
export interface AssignmentRow {
  id: number;
  selectedApp: DsSelectOption | null;
  selectedUnits: DsSelectOption[];
  locationFlags?: Record<string, LocationFlags>;
}

export interface AddUserRoleTableRow extends TableRowData {
  rowId: number;
  id: number;
  selectedApp: DsSelectOption | null;
  selectedUnits: DsSelectOption[];
}


export interface AddCheckboxRow extends TableRowData {
  rowId: number;
  locationId: string;
  locationName: string;
  isDefault: boolean;
  isProfileVisible: boolean;
}

export interface UserCache {
  options: DsSelectOption[];
}


/// Api
// Assignment object required by POST API
export interface AddUserRoleAssignment {
  roleId: number;
  organizationUnitId: number;
  isDefault: boolean;
  isProfileVisible: boolean;
}

// POST request body
export interface AddUserRoleRequest {
  userIds:number[];
  assignments: AddUserRoleAssignment[];
}

// POST API response
export interface AddUserRoleResponse {
  success: boolean;
  message: string;
  userId: number[];
  createdAssignments: number;
}
